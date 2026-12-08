"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type {
    AuthContextType,
    LoginCredentials,
    ProfileUpdate,
    RegisterCredentials,
    User,
} from "@/types/auth";
import type { TelegramSessionUser } from "@/services/telegram-auth";
import { authService } from "@/services/auth";
import { telegramAuthService } from "@/services/telegram-auth";
import { clearCsrfToken } from "@/services/csrf";
import { useToast } from "@/hooks/use-toast";
import { COOKIE_NAMES, deleteCookie, getCookie } from "@/lib/cookies";
import { isTokenExpired } from "@/lib/jwt";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function mapTelegramUser(user: TelegramSessionUser): User {
    const nickname = user.nickname || "";
    return {
        id: user.id,
        username: nickname || user.username,
        nickname,
        name: user.name || nickname || user.username,
        bio: user.bio || "",
        telegramUsername: user.telegram_username || "",
        avatarUrl: user.avatar_url || user.photo_url || "",
        hasCustomAvatar: Boolean(user.has_custom_avatar),
        email: user.email,
        provider: user.provider,
        confirmed: true,
        blocked: false,
        createdAt: "",
        updatedAt: "",
        telegramId: user.telegram_id,
        photoUrl: user.photo_url,
        source: "telegram",
    };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loginOpen, setLoginOpen] = useState(false);
    const [nicknameDialogOpen, setNicknameDialogOpen] = useState(false);
    const userRef = useRef<User | null>(null);
    const telegramAuthPending = useRef(false);
    const { toast } = useToast();

    userRef.current = user;

    // Telegram accounts may have no public username: ask for a nickname.
    useEffect(() => {
        if (user?.source === "telegram" && !user.nickname) {
            setNicknameDialogOpen(true);
        }
    }, [user]);

    useEffect(() => {
        let cancelled = false;

        const authenticateWithTelegram = async (initData: string) => {
            if (!initData || userRef.current || telegramAuthPending.current) {
                return;
            }

            telegramAuthPending.current = true;
            try {
                const { user: telegramUser } =
                    await telegramAuthService.loginWithWebApp(initData);
                if (!cancelled) {
                    setUser(mapTelegramUser(telegramUser));
                }
            } catch {
                // The Mini App will simply show the regular sign-in card.
            } finally {
                telegramAuthPending.current = false;
            }
        };

        const consumeTelegramLoginLink = async (): Promise<boolean> => {
            const url = new URL(window.location.href);
            const loginToken = url.searchParams.get("telegram_login");
            if (!loginToken) {
                return false;
            }

            url.searchParams.delete("telegram_login");
            window.history.replaceState(
                window.history.state,
                "",
                `${url.pathname}${url.search}${url.hash}`,
            );

            try {
                const result =
                    await telegramAuthService.checkLinkLogin(loginToken);
                if (result.status === "ok" && result.user && !cancelled) {
                    setUser(mapTelegramUser(result.user));
                    toast({
                        title: "Success",
                        description: "Signed in with Telegram",
                    });
                    return true;
                }
            } catch {
                // The link may already be used or expired. Fall back to the
                // regular session checks below.
            }

            return false;
        };

        const initAuth = async () => {
            try {
                if (await consumeTelegramLoginLink()) {
                    return;
                }

                const token = getCookie(COOKIE_NAMES.AUTH_TOKEN);
                if (token && !isTokenExpired(token)) {
                    try {
                        const userData = await authService.me();
                        if (!cancelled) {
                            setUser(userData);
                        }
                        return;
                    } catch {
                        // Fall through to the Django/Telegram session.
                    }
                }

                try {
                    const telegramUser = await telegramAuthService.getSession();
                    if (!cancelled) {
                        setUser(mapTelegramUser(telegramUser));
                    }
                    return;
                } catch {
                    // No Django session yet.
                }

                const initData = window.Telegram?.WebApp?.initData;
                if (initData) {
                    await authenticateWithTelegram(initData);
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        initAuth();

        const handleTelegramReady = (event: Event) => {
            const initData = (
                event as CustomEvent<{ initData?: string }>
            ).detail?.initData;
            if (initData) {
                void authenticateWithTelegram(initData);
            }
        };

        // Listen for unauthorized events (401 responses)
        const handleUnauthorized = () => {
            setUser(null);
            toast({
                title: "Session expired",
                description: "Please log in again",
                variant: "destructive",
            });
        };

        // Listen for token expiration events
        const handleTokenExpired = () => {
            setUser(null);
            toast({
                title: "Session expired",
                description: "Your session has expired. Please log in again.",
                variant: "destructive",
            });
        };

        window.addEventListener("telegram:ready", handleTelegramReady);
        window.addEventListener("auth:unauthorized", handleUnauthorized);
        window.addEventListener("auth:token-expired", handleTokenExpired);

        return () => {
            cancelled = true;
            window.removeEventListener("telegram:ready", handleTelegramReady);
            window.removeEventListener("auth:unauthorized", handleUnauthorized);
            window.removeEventListener("auth:token-expired", handleTokenExpired);
        };
    }, [toast]);

    const login = async (credentials: LoginCredentials) => {
        try {
            const { user: userData } = await authService.login(credentials);
            setUser(userData);
            toast({
                title: "Success",
                description: "Logged in successfully",
            });
        } catch (error: any) {
            const message = error.response?.data?.error?.message || "Invalid identifier or password";
            toast({
                title: "Error",
                description: message,
                variant: "destructive",
            });
            throw error;
        }
    };

    const register = async (credentials: RegisterCredentials) => {
        try {
            const { user: userData } = await authService.register(credentials);
            setUser(userData);
            toast({
                title: "Success",
                description: "Account created successfully",
            });
        } catch (error: any) {
            const message = error.response?.data?.error?.message || "Failed to register";
            toast({
                title: "Error",
                description: message,
                variant: "destructive",
            });
            throw error;
        }
    };

    const loginWithTelegramWidget = async (payload: Record<string, string>) => {
        try {
            const { user: telegramUser } =
                await telegramAuthService.loginWithWidget(payload);
            setUser(mapTelegramUser(telegramUser));
            toast({
                title: "Success",
                description: "Signed in with Telegram",
            });
        } catch (error: any) {
            const message =
                error.response?.data?.detail || "Could not sign in with Telegram";
            toast({
                title: "Error",
                description: message,
                variant: "destructive",
            });
            throw error;
        }
    };

    const loginWithTelegramWebApp = async () => {
        const initData = window.Telegram?.WebApp?.initData;
        if (!initData) {
            throw new Error("Open this page inside Telegram");
        }

        const { user: telegramUser } =
            await telegramAuthService.loginWithWebApp(initData);
        setUser(mapTelegramUser(telegramUser));
    };

    const refreshTelegramSession = async () => {
        const telegramUser = await telegramAuthService.getSession();
        setUser(mapTelegramUser(telegramUser));
    };

    const updateProfile = async (payload: ProfileUpdate) => {
        try {
            const telegramUser =
                await telegramAuthService.updateProfile(payload);
            setUser(mapTelegramUser(telegramUser));
            toast({
                title: "Profile updated",
                description: "Your changes have been saved.",
            });
        } catch (error: any) {
            const message =
                error.response?.data?.nickname?.[0] ||
                error.response?.data?.bio?.[0] ||
                error.response?.data?.avatar?.[0] ||
                error.response?.data?.detail ||
                "Could not update profile";
            toast({
                title: "Error",
                description: message,
                variant: "destructive",
            });
            throw error;
        }
    };

    const updateNickname = async (nickname: string) => {
        await updateProfile({ nickname });
    };

    const logout = async () => {
        try {
            await Promise.allSettled([
                authService.logout(),
                telegramAuthService.logout(),
            ]);
        } catch (error) {
            // Ignore logout errors
        } finally {
            deleteCookie(COOKIE_NAMES.AUTH_TOKEN);
            clearCsrfToken();
            setUser(null);
            toast({
                title: "Logged out",
                description: "You have been logged out successfully",
            });
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                loginOpen,
                isAuthenticated: !!user,
                nicknameDialogOpen,
                login,
                register,
                loginWithTelegramWidget,
                loginWithTelegramWebApp,
                refreshTelegramSession,
                updateProfile,
                updateNickname,
                logout,
                setLoginOpen,
                setNicknameDialogOpen,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
