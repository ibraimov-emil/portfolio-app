import type {Metadata, Viewport} from "next";
import {Inter} from "next/font/google";
import "./globals.css";
import {Providers} from "@/components/shared/providers";
import {TelegramScript} from "@/components/telegram/telegram-script";
import {SITE, SITE_URL} from "@/lib/site";
import {getServerLocale, getServerTranslations} from "@/lib/server-locale";

const inter = Inter({subsets: ["latin"]});

// Runs before hydration and applies the saved film skin so the shell never
// flashes the neutral theme. The document language is rendered from the locale
// cookie on the server, so it no longer needs a client-side patch.
const bootScript = `(function(){try{var value=localStorage.getItem("film-theme");if(value==="pirates"||value==="hogwarts"){document.documentElement.setAttribute("data-film",value);}}catch(error){}})();`;

// Verification codes for Google Search Console and Yandex Webmaster.
// Env vars win; the literals below keep the deployed site verifiable without
// extra Vercel configuration. Verification tokens are public by design — they
// only prove that whoever controls the code also controls the site.
const GOOGLE_VERIFICATION_FALLBACK = "4wJycp9CqutAq49OYe4qnQ_qSI2EE-dNtA7WDrKwSKY";
const YANDEX_VERIFICATION_FALLBACK = "cf75a4235b5a491b";

const googleVerification =
    process.env.GOOGLE_SITE_VERIFICATION ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
    GOOGLE_VERIFICATION_FALLBACK;
const yandexVerification =
    process.env.YANDEX_VERIFICATION ||
    process.env.NEXT_PUBLIC_YANDEX_VERIFICATION ||
    YANDEX_VERIFICATION_FALLBACK;

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: "Emil Ibraimov — Frontend developer (React / Next.js)",
        template: "%s | Emil Ibraimov",
    },
    description:
        "Emil Ibraimov (Эмиль Ибраимов) — frontend developer with 4+ years in React and Next.js. Interactive labs, a blog about product UI, a personal time tracker and a full CV.",
    applicationName: SITE.name,
    authors: [{name: SITE.name, url: SITE_URL}],
    creator: SITE.name,
    publisher: SITE.name,
    category: "technology",
    keywords: [
        "Emil Ibraimov",
        "Эмиль Ибраимов",
        "frontend developer",
        "frontend разработчик",
        "React developer",
        "Next.js developer",
        "TypeScript",
        "portfolio",
        "Sevastopol",
    ],
    alternates: {
        types: {
            "application/rss+xml": "/blog/rss.xml",
        },
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
        type: "website",
        siteName: SITE.name,
        locale: "en_US",
        alternateLocale: ["ru_RU"],
        url: "/",
        title: "Emil Ibraimov — Frontend developer (React / Next.js)",
        description:
            "Portfolio, interactive React / Next.js labs, a frontend blog, a personal time tracker and a full CV.",
        images: [{url: "/opengraph-image", width: 1200, height: 630, alt: "Emil Ibraimov — Frontend developer"}],
    },
    twitter: {
        card: "summary_large_image",
        title: "Emil Ibraimov — Frontend developer (React / Next.js)",
        description:
            "Portfolio, interactive React / Next.js labs, a frontend blog, a personal time tracker and a full CV.",
        images: ["/opengraph-image"],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
    verification: {
        google: googleVerification || undefined,
        yandex: yandexVerification || undefined,
    },
    formatDetection: {
        telephone: false,
        email: false,
        address: false,
    },
};

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: [
        {media: "(prefers-color-scheme: light)", color: "#ffffff"},
        {media: "(prefers-color-scheme: dark)", color: "#0c0a09"},
    ],
};

export default async function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    const locale = await getServerLocale();
    const messages = await getServerTranslations(locale);

    return (
        <html lang={locale} suppressHydrationWarning>
        <body className={inter.className}>
        <script
            id="film-theme-init"
            dangerouslySetInnerHTML={{__html: bootScript}}
        />
        <TelegramScript/>
        <Providers initialLocale={locale} initialMessages={messages}>{children}</Providers></body>
        </html>
    );
}
