import type {Metadata} from "next";
import {Inter} from "next/font/google";
import "./globals.css";
import {Providers} from "@/components/shared/providers";
import {TelegramScript} from "@/components/telegram/telegram-script";

const inter = Inter({subsets: ["latin"]});

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body className={inter.className}>
        <TelegramScript/>
        <Providers>{children}</Providers></body>
        </html>
    );
}
