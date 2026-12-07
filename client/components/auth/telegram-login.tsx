"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useTelegram } from "@/components/telegram/telegram-provider";
import { telegramAuthService } from "@/services/telegram-auth";

interface TelegramLoginProps {
    onSuccess?: () => void;
}

export function TelegramLogin({ onSuccess }: TelegramLoginProps) {
    const { isTelegram } = useTelegram();
    const { loginWithTelegramWidget, loginWithTelegramWebApp } = useAuth();
    const containerRef = useRef<HTMLDivElement>(null);
    const [botUsername, setBotUsername] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const successRef = useRef(onSuccess);
    successRef.current = onSuccess;
    const widgetLoginRef = useRef(loginWithTelegramWidget);
    widgetLoginRef.current = loginWithTelegramWidget;

    useEffect(() => {
        let cancelled = false;

        telegramAuthService
            .getConfig()
            .then((config) => {
                if (!cancelled) {
                    setBotUsername(config.bot_username.trim());
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setBotUsername("");
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        const container = containerRef.current;
        if (isTelegram || !botUsername || !container) {
            return;
        }

        const handleTelegramAuth = async (user: Record<string, string>) => {
            setIsLoading(true);
            setError(null);
            try {
                await widgetLoginRef.current(user);
                successRef.current?.();
            } catch (authError: any) {
                setError(
                    authError?.response?.data?.detail ??
                        "Telegram sign-in failed. Please try again.",
                );
            } finally {
                setIsLoading(false);
            }
        };

        window.onTelegramAuth = handleTelegramAuth;
        container.replaceChildren();

        const script = document.createElement("script");
        script.src = "https://telegram.org/js/telegram-widget.js?22";
        script.async = true;
        script.setAttribute("data-telegram-login", botUsername);
        script.setAttribute("data-size", "large");
        script.setAttribute("data-radius", "8");
        script.setAttribute("data-request-access", "write");
        script.setAttribute("data-onauth", "onTelegramAuth(user)");
        container.appendChild(script);

        return () => {
            if (window.onTelegramAuth === handleTelegramAuth) {
                delete window.onTelegramAuth;
            }
            container.replaceChildren();
        };
    }, [botUsername, isTelegram]);

    const handleWebAppLogin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            await loginWithTelegramWebApp();
            successRef.current?.();
        } catch (authError: any) {
            setError(authError?.message ?? "Telegram sign-in failed");
        } finally {
            setIsLoading(false);
        }
    };

    if (isTelegram) {
        return (
            <div className="space-y-2">
                <Button
                    type="button"
                    className="w-full"
                    onClick={handleWebAppLogin}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="mr-2 h-4 w-4" />
                    )}
                    Continue with Telegram
                </Button>
                {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
        );
    }

    if (!botUsername) {
        return null;
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    or
                </span>
                <span className="h-px flex-1 bg-border" />
            </div>
            <div className="flex min-h-[44px] items-center justify-center">
                {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                ) : (
                    <div ref={containerRef} className="flex justify-center" />
                )}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
