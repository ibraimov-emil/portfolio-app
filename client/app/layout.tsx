import type {Metadata} from "next";
import {Inter} from "next/font/google";
import "./globals.css";
import {Providers} from "@/components/shared/providers";
import {TelegramScript} from "@/components/telegram/telegram-script";

const inter = Inter({subsets: ["latin"]});

// Applies the saved film skin before the first paint so the shell never flashes
// the neutral theme. Kept tiny and dependency-free; FilmThemeProvider takes
// over once React hydrates.
const filmThemeScript = `(function(){try{var value=localStorage.getItem("film-theme");if(value==="pirates"||value==="hogwarts"){document.documentElement.setAttribute("data-film",value);}}catch(error){}})();`;

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
        <body className={inter.className}>
        <script
            id="film-theme-init"
            dangerouslySetInnerHTML={{__html: filmThemeScript}}
        />
        <TelegramScript/>
        <Providers>{children}</Providers></body>
        </html>
    );
}
