'use client';
import React from 'react';
import {ThemeProvider} from "@/components/shared/theme-provider";
import {FilmThemeProvider} from "@/components/shared/film-theme-provider";
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {Toaster} from "@/components/ui/toaster";
import {AuthProvider} from "@/contexts/auth-context";
import {TelegramProvider} from "@/components/telegram/telegram-provider";
import {NextIntlClientProvider} from 'next-intl';
import {getLocale, getMessages} from '@/lib/locale';
import type {Locale} from '@/i18n/config';
import { Provider as ReduxProvider } from 'react-redux';
import { store } from '@/store';

const queryClient = new QueryClient()

type ProvidersProps = React.PropsWithChildren<{
    initialLocale: Locale;
    // Messages are serialized from the server so the first render already has
    // translations. Without this the whole tree would have to wait for a
    // client-side effect, which leaves crawlers with an empty HTML document.
    initialMessages: Record<string, unknown>;
}>;

export const Providers: React.FC<ProvidersProps> = ({children, initialLocale, initialMessages}) => {
    const [locale, setLocale] = React.useState<Locale>(initialLocale);
    const [messages, setMessages] = React.useState(initialMessages);

    React.useEffect(() => {
        const loadLocale = async () => {
            const currentLocale = getLocale();
            if (currentLocale === locale) return;

            const msgs = await getMessages(currentLocale);
            setLocale(currentLocale);
            setMessages(msgs);
        };

        loadLocale();

        // Listen for locale changes (setLocale reloads the page, this keeps other
        // consumers in sync if a future flow updates the cookie without reloading).
        const handleLocaleChange = () => {
            loadLocale();
        };
        window.addEventListener('locale-change', handleLocaleChange as EventListener);
        return () => {
            window.removeEventListener('locale-change', handleLocaleChange as EventListener);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locale]);

    return (
        <>
            <NextIntlClientProvider locale={locale} messages={messages} timeZone="UTC">
                <ThemeProvider attribute="class" defaultTheme="light">
                    <FilmThemeProvider>
                        <ReduxProvider store={store}>
                            <QueryClientProvider client={queryClient}>
                                <TelegramProvider>
                                    <AuthProvider>
                                        {children}
                                        <Toaster />
                                    </AuthProvider>
                                </TelegramProvider>
                            </QueryClientProvider>
                        </ReduxProvider>
                    </FilmThemeProvider>
                </ThemeProvider>
            </NextIntlClientProvider>
        </>
    );
};
