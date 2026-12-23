import type { Locale } from "@/i18n/config";

/**
 * Canonical site URL.
 *
 * Set NEXT_PUBLIC_SITE_URL in the deployment (and locally) to the domain the
 * site is actually served from. The fallback keeps metadata, sitemap and
 * robots.txt valid even when the variable is missing.
 */
export const SITE_URL = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://cv-emil.vercel.app"
).replace(/\/+$/, "");

export const SITE = {
    name: "Emil Ibraimov",
    alternateNames: ["Эмиль Ибраимов", "Emil Ibramovich", "ibraimov-emil"],
    email: "emil.ibramovich@gmail.com",
    telegram: "https://t.me/tg_emil",
    telegramHandle: "@tg_emil",
    github: "https://github.com/ibraimov-emil",
    location: {
        en: "Sevastopol",
        ru: "Севастополь",
    },
    jobTitle: {
        en: "Frontend developer",
        ru: "Frontend-разработчик",
    },
    role: {
        en: "Frontend developer (React / Next.js)",
        ru: "Frontend-разработчик (React / Next.js)",
    },
} as const;

export function absoluteUrl(path = "/") {
    return new URL(path, `${SITE_URL}/`).toString();
}

export type SeoPageKey = "home" | "labs" | "blog" | "tools" | "about" | "cv";

type SeoCopy = {
    title: string;
    description: string;
};

/**
 * Titles do not include the brand: the root layout appends "| Emil Ibraimov"
 * through the title template. The home page uses an absolute title instead.
 */
export const SEO_COPY: Record<Locale, Record<SeoPageKey, SeoCopy>> = {
    en: {
        home: {
            title: "Emil Ibraimov — Frontend developer (React / Next.js)",
            description:
                "Emil Ibraimov (Эмиль Ибраимов) — frontend developer with 4+ years in React and Next.js. Interactive labs, a blog about product UI, a personal time tracker and a full CV.",
        },
        labs: {
            title: "Labs — frontend demos",
            description:
                "Interactive React and Next.js demos: marketplace, RTK Query, TanStack Query, realtime chat, AI chat and cinematic themed pages built as public proof of frontend skills.",
        },
        blog: {
            title: "Blog — frontend notes",
            description:
                "Notes on frontend architecture, Next.js App Router, TypeScript and product UI — practical write-ups from real projects without NDA case details.",
        },
        tools: {
            title: "Tools — time tracker",
            description:
                "A personal time tracker for projects and tasks: one running timer, daily totals and recent entries. More frontend tools are on the way.",
        },
        about: {
            title: "About",
            description:
                "Frontend developer based in Sevastopol. 4+ years building marketplaces, catalogs, map products and SEO-critical sites with React, Next.js and TypeScript.",
        },
        cv: {
            title: "Resume / CV",
            description:
                "Resume of Emil Ibraimov: 4+ years in frontend, React and Next.js, marketplaces, maps, auth, payments, WebSockets and performance work.",
        },
    },
    ru: {
        home: {
            title: "Эмиль Ибраимов — Frontend-разработчик (React / Next.js)",
            description:
                "Эмиль Ибраимов (Emil Ibraimov) — frontend-разработчик с опытом 4+ года на React и Next.js. Интерактивные Labs, блог о продуктовом UI, личный трекер времени и резюме.",
        },
        labs: {
            title: "Labs — фронтенд-демо",
            description:
                "Интерактивные демо на React и Next.js: маркетплейс, RTK Query, TanStack Query, realtime-чат, AI-чат и страницы в киноэстетике — публичное доказательство навыков.",
        },
        blog: {
            title: "Блог — заметки о фронтенде",
            description:
                "Заметки об архитектуре фронтенда, Next.js App Router, TypeScript и продуктовом UI — практический опыт без NDA-кейсов.",
        },
        tools: {
            title: "Инструменты — трекер времени",
            description:
                "Личный трекер времени для проектов и задач: один активный таймер, суммы за день и последние записи. Дальше — больше инструментов.",
        },
        about: {
            title: "Обо мне",
            description:
                "Frontend-разработчик из Севастополя. 4+ года делаю маркетплейсы, каталоги, продукты с картами и SEO-критичные сайты на React, Next.js и TypeScript.",
        },
        cv: {
            title: "Резюме / CV",
            description:
                "Резюме Эмиля Ибраимова: 4+ года во фронтенде, React и Next.js, маркетплейсы, карты, авторизация, платежи, WebSockets и производительность.",
        },
    },
};

export type PracticeSeoKey =
    | "marketplace"
    | "rtk"
    | "tanstack"
    | "chat"
    | "ai-chat"
    | "audio-together";

/**
 * Practice demos are client-rendered experiments, so their metadata is kept in
 * English (the crawler default) and defined statically.
 */
export const PRACTICE_SEO: Record<PracticeSeoKey, SeoCopy & { path: string }> = {
    marketplace: {
        title: "Marketplace Demo",
        description:
            "A construction-materials marketplace demo built with React and Next.js: catalog, cart, orders, supplier portal and a foundation calculator.",
        path: "/practice/marketplace",
    },
    rtk: {
        title: "RTK Query Demo",
        description:
            "A vacancies board built with Redux Toolkit and RTK Query: typed API slices, list, create, edit and delete flows.",
        path: "/practice/rtk",
    },
    tanstack: {
        title: "TanStack Query Demo",
        description:
            "A company directory built with TanStack Query: caching, mutations, optimistic updates and per-company pages.",
        path: "/practice/tanstack",
    },
    chat: {
        title: "Realtime Chat Demo",
        description:
            "A realtime chat demo with Socket.IO, guest sessions and message history.",
        path: "/practice/chat",
    },
    "ai-chat": {
        title: "AI Chat Demo",
        description:
            "A streaming AI chat demo with topics, conversation history and a custom streaming hook.",
        path: "/practice/ai-chat",
    },
    "audio-together": {
        title: "Audio Together",
        description:
            "Real-time collaborative music listening: create public or private rooms, invite friends, upload tracks or pick from the library, and listen in perfect sync across devices.",
        path: "/practice/audio-together",
    },
};

/**
 * Routes that deserve a place in sitemap.xml, ordered by importance.
 * Blog posts are appended dynamically.
 */
export const SITEMAP_ROUTES: Array<{
    path: string;
    priority: number;
    changeFrequency: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
}> = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/labs", priority: 0.9, changeFrequency: "weekly" },
    { path: "/blog", priority: 0.9, changeFrequency: "daily" },
    { path: "/cv", priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/tools", priority: 0.6, changeFrequency: "monthly" },
    { path: "/practice/pirates-of-the-caribbean", priority: 0.8, changeFrequency: "monthly" },
    { path: "/practice/hp-story-book", priority: 0.8, changeFrequency: "monthly" },
    { path: "/practice/marketplace", priority: 0.6, changeFrequency: "monthly" },
    { path: "/practice/rtk", priority: 0.6, changeFrequency: "monthly" },
    { path: "/practice/tanstack", priority: 0.6, changeFrequency: "monthly" },
    { path: "/practice/ai-chat", priority: 0.5, changeFrequency: "monthly" },
    { path: "/practice/chat", priority: 0.5, changeFrequency: "monthly" },
    { path: "/practice/audio-together", priority: 0.6, changeFrequency: "monthly" },
];
