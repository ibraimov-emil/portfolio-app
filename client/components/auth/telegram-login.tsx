"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useTelegram } from "@/components/telegram/telegram-provider";
import {
    telegramAuthService,
    type TelegramLinkStart,
} from "@/services/telegram-auth";

interface TelegramLoginProps {
    onSuccess?: () => void;
}

const POLL_INTERVAL_MS = 2000;

function sleep(ms: number) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function describeWebAppError(error: any): string {
    const detail = error?.response?.data?.detail;
    if (typeof detail === "string" && detail) {
        if (/expired/i.test(detail)) {
            return "Данные Telegram устарели. Закройте и заново откройте Mini App.";
        }
        if (/signature/i.test(detail)) {
            return "Не удалось проверить данные Telegram. Закройте и откройте Mini App заново.";
        }
        if (/token is not configured/i.test(detail)) {
            return "Вход через Telegram временно недоступен.";
        }
        return detail;
    }
    return error?.message ?? "Не удалось войти через Telegram.";
}

export function TelegramLogin({ onSuccess }: TelegramLoginProps) {
    const { isTelegram } = useTelegram();
    const { loginWithTelegramWebApp, refreshTelegramSession } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [pending, setPending] = useState<TelegramLinkStart | null>(null);
    const [error, setError] = useState<string | null>(null);
    const cancelledRef = useRef(false);
    const pollingRef = useRef(false);

    const successRef = useRef(onSuccess);
    successRef.current = onSuccess;

    useEffect(() => {
        cancelledRef.current = false;
        return () => {
            cancelledRef.current = true;
            pollingRef.current = false;
        };
    }, []);

    const handleWebAppLogin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            await loginWithTelegramWebApp();
            successRef.current?.();
        } catch (authError: any) {
            setError(describeWebAppError(authError));
        } finally {
            setIsLoading(false);
        }
    };

    const waitForConfirmation = async (start: TelegramLinkStart) => {
        const deadline = Date.now() + start.expires_in * 1000;

        while (
            pollingRef.current &&
            !cancelledRef.current &&
            Date.now() < deadline
        ) {
            await sleep(POLL_INTERVAL_MS);
            if (!pollingRef.current || cancelledRef.current) {
                return;
            }

            try {
                const result = await telegramAuthService.checkLinkLogin(
                    start.token,
                );

                if (result.status === "ok") {
                    pollingRef.current = false;
                    await refreshTelegramSession();
                    successRef.current?.();
                    return;
                }
            } catch (pollError: any) {
                const responseStatus = pollError?.response?.status;

                if (responseStatus === 410) {
                    pollingRef.current = false;
                    setError(
                        "Ссылка для входа устарела. Попробуйте ещё раз.",
                    );
                    return;
                }

                if (responseStatus === 409) {
                    pollingRef.current = false;
                    try {
                        await refreshTelegramSession();
                        successRef.current?.();
                    } catch {
                        setError(
                            "Эта ссылка уже использована. Запросите новую.",
                        );
                    }
                    return;
                }

                if (responseStatus === 404) {
                    pollingRef.current = false;
                    setError("Ссылка не найдена. Запросите новую.");
                    return;
                }

                // Network hiccups are expected while polling; keep trying.
            }
        }

        if (pollingRef.current && !cancelledRef.current) {
            pollingRef.current = false;
            setError(
                "Не дождались подтверждения в Telegram. Попробуйте ещё раз.",
            );
        }
    };

    const handleLinkLogin = async () => {
        setIsLoading(true);
        setError(null);
        setPending(null);

        try {
            const start = await telegramAuthService.startLinkLogin();
            if (cancelledRef.current) {
                return;
            }

            setPending(start);
            setIsLoading(false);
            pollingRef.current = true;

            // Open the Telegram app right away. The panel below always keeps a
            // clickable fallback for browsers that block custom schemes.
            try {
                window.location.assign(start.deep_link);
            } catch {
                // Ignore; the fallback link is rendered below.
            }

            await waitForConfirmation(start);
        } catch (linkError: any) {
            pollingRef.current = false;
            setError(
                linkError?.response?.data?.detail ??
                    "Не удалось начать вход через Telegram. Попробуйте ещё раз.",
            );
        } finally {
            if (!cancelledRef.current) {
                setIsLoading(false);
            }
        }
    };

    const reset = () => {
        pollingRef.current = false;
        setPending(null);
        setError(null);
        setIsLoading(false);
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
                    Продолжить с Telegram
                </Button>
                {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
        );
    }

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    или
                </span>
                <span className="h-px flex-1 bg-border" />
            </div>

            {pending ? (
                <div className="space-y-3 rounded-lg border bg-muted/40 p-4 text-center">
                    <p className="text-sm font-medium">
                        Подтвердите вход в Telegram
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Откройте Telegram, нажмите «Start» и вернитесь сюда.
                        Страница обновится автоматически.
                    </p>
                    {isLoading || !error ? (
                        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Ждём подтверждения…
                        </div>
                    ) : null}
                    <div className="flex flex-col gap-2">
                        <Button asChild className="w-full">
                            <a href={pending.deep_link}>
                                <Send className="mr-2 h-4 w-4" />
                                Открыть Telegram
                            </a>
                        </Button>
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="w-full"
                        >
                            <a
                                href={pending.web_link}
                                target="_blank"
                                rel="noreferrer"
                            >
                                <ExternalLink className="mr-2 h-4 w-4" />
                                Открыть через браузер
                            </a>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={reset}
                        >
                            Отменить
                        </Button>
                    </div>
                </div>
            ) : (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handleLinkLogin}
                    disabled={isLoading}
                >
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="mr-2 h-4 w-4" />
                    )}
                    Войти через Telegram
                </Button>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
    );
}
