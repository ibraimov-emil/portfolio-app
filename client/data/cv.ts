import type { Locale } from "@/i18n/config";

export type CvLink = {
    label: string;
    href: string;
};

export type CvProject = {
    title: string;
    description?: string;
    bullets: string[];
    stack?: string;
};

export type CvJob = {
    company: string;
    role: string;
    period: string;
    summary?: string;
    bullets?: string[];
    projects?: CvProject[];
    stack?: string;
};

export type CvEducation = {
    degree: string;
    program: string;
    school: string;
    period: string;
};

export type CvCourse = {
    name: string;
    period: string;
};

export type CvContent = {
    name: string;
    role: string;
    location: string;
    phone: CvLink;
    telegram: CvLink;
    email: CvLink;
    github: CvLink;
    aboutTitle: string;
    about: string;
    experienceTitle: string;
    experience: CvJob[];
    educationTitle: string;
    education: CvEducation[];
    coursesTitle: string;
    courses: CvCourse[];
    skillsTitle: string;
    skills: string[];
    stackLabel: string;
    labsTitle: string;
    labsHint: string;
};

export const CV: Record<Locale, CvContent> = {
    ru: {
        name: "Ибраимов Эмиль Ибрамович",
        role: "Frontend-разработчик (React / Next.js), 4+ года опыта",
        location: "Севастополь",
        phone: {
            label: "+7 978 820 84 50",
            href: "tel:+79788208450",
        },
        telegram: {
            label: "@tg_emil",
            href: "https://t.me/tg_emil",
        },
        email: {
            label: "emil.ibramovich@gmail.com",
            href: "mailto:emil.ibramovich@gmail.com",
        },
        github: {
            label: "github.com/ibraimov-emil",
            href: "https://github.com/ibraimov-emil",
        },
        aboutTitle: "О себе",
        about: "Frontend-разработчик (React / Next.js), 4+ года опыта. Создаю маркетплейсы, каталоги, B2B-системы и SEO-критичные сайты на React и Next.js. Работаю с картами (2GIS, OSM), авторизацией, платёжными интеграциями, WebSocket и оптимизацией производительности. Участвую в проектировании API вместе с backend-командой.",
        experienceTitle: "Опыт работы",
        experience: [
            {
                company: "Multikey Studio",
                role: "Middle Frontend Developer",
                period: "Сентябрь 2023 – Сентябрь 2026",
                projects: [
                    {
                        title: "Сервис-путеводитель (Next.js 14-16)",
                        bullets: [
                            "Проектирование архитектуры на Next.js App Router, разделение на провайдеры, контексты, серверные экшены и клиентские компоненты.",
                            "SSR/SSG для SEO-критичных страниц; динамические sitemaps (places, routes, tours, events) с автообновлением каждые 24 часа.",
                            "Интегрировал 2GIS MapGL API, кластеризировал 10 000+ объектов, реализованы кастомные маркеры, оптимизировал рендеринг через invalidateSize и lazy-инициализацию карты.",
                            "Модуль маршрутов: парсинг геометрии из 2GIS Directions API (LINESTRING → координаты), отображение маршрутов на карте.",
                            "Реализовал авторизацию с помощью Next Auth, refresh token flow, защищённые роуты через middleware.",
                            "Оптимизировал загрузку и работу каталога: code-splitting, memoization и debounce снизили количество лишних запросов и вычислений.",
                            "Отключил ISR для динамических страниц и сократил размер бандла.",
                        ],
                        stack: "Next.js (App Router), TypeScript, MUI, 2GIS MapGL API, Next Auth, Axios, Tailwind CSS, OSM.",
                    },
                    {
                        title: "P2P Маркетплейс аренды (React SPA)",
                        description: "Платформа, где пользователи могут сдавать и арендовать объекты (квартиры, технику или инструменты).",
                        bullets: [
                            "Реализовал сложную систему фильтрации товаров/объектов (по цене, рейтингу, удалённости, характеристикам).",
                            "Настроил синхронизацию состояния фильтров с URL (через query-params).",
                            "Использовал debounce для оптимизации поисковых запросов.",
                            "Разработал многошаговую форму (Wizard) оформления заказа (выбор дат → выбор доп. опций → ввод данных → оплата).",
                            "Реализовал валидацию пересекающихся дат (чтобы нельзя было забронировать уже занятое время).",
                            "Интегрировал эквайринг (платёжный виджет) и обработку статусов оплаты.",
                            "Написал модуль чата для общения между арендатором и владельцем на WebSockets.",
                            "Реализовал оптимистичный UI для отправки сообщений (сообщение появляется мгновенно, галочка доставки после ответа сервера).",
                            "Сделал бесконечный скролл истории сообщений вверх.",
                            "Сделал интерфейс загрузки фотографий с возможностью менять их порядок (Drag-and-Drop) и предпросмотром.",
                            "Реализовал редактирование профиля и списка «Избранное» с сохранением данных в Redux Store.",
                        ],
                        stack: "React 18, TypeScript, Redux Toolkit (RTK), React Hook Form, Socket.io (для чата), Yandex Maps API.",
                    },
                    {
                        title: "Электронный каталог товаров для госзакупок Казахстана (Vue 2 + Vuetify)",
                        bullets: [
                            "Поддержка и развитие существующей B2B-системы.",
                            "Разработка новых модулей (отчёты, новые фильтры в таблицах) в рамках существующей архитектуры.",
                            "Интегрировал интерфейс с backend Битрикс24 через REST API.",
                        ],
                    },
                    {
                        title: "Сайт и маркетплейс недвижимости на Бали (Framer)",
                        description: "Разработка и поддержка сайта на Framer — сайт и маркетплейс недвижимости на Бали с объектами на карте. Многоязычный сайт аналитического агентства с каталогом объектов, фильтрами, интерактивной картой и мультивалютностью.",
                        bullets: [
                            "Собрал каталог объектов (виллы, апартаменты, таунхаусы, пентхаусы, земля, коммерция) с карточками и сортировкой по новизне и цене.",
                            "Реализовал фильтры по типу объекта, локации (20+ районов Бали), числу спален, стоимости, сроку сдачи, типу владения (Freehold/Leasehold) и статусу (Off-plan, готовое, переуступка).",
                            "Добавил интерактивную карту с объектами и POI острова (пляжи, отели, школы, больницы, достопримечательности) и переключатель «список / карта».",
                            "Настроил переключение валют (IDR, USD, EUR, AUD, а в каталоге ещё UAH и RUB).",
                            "Оформил главную страницу (блоки с ключевыми показателями, услуги, YouTube-видео, формы подписки и контактов).",
                            "Сайт содержит 300+ объектов в каталоге.",
                        ],
                    },
                    {
                        title: "Разработка и поддержка сайтов на Webflow",
                        bullets: [
                            "Разработал 10 сайтов на Webflow и поддерживал 2.",
                            "Для интерактивности использован GSAP.",
                        ],
                    },
                ],
            },
            {
                company: "Проектная работа",
                role: "Middle Frontend Developer",
                period: "Янв. 2023 – Авг. 2023",
                bullets: [
                    "Разрабатывал CRM-систему для автоматизации бизнес-процессов (управление заявками, аналитика, дашборды).",
                    "Разработал библиотеку UI-компонентов (Storybook) с нуля (кнопки, инпуты, модальные окна, таблицы с виртуализацией). Это позволило собирать новые страницы в 2 раза быстрее.",
                    "Реализовал сложные формы с валидацией (React Hook Form + Zod) и зависимыми полями (multi-step forms).",
                    "Интегрировал Frontend с REST API: настройка интерцепторов axios, обработка ошибок, обновление токенов, кеширование данных с помощью TanStack Query (React Query).",
                    "Участвовал в проектировании API вместе с бэкенд-командой, что позволило избежать проблем при интеграции.",
                    "Настроил CI/CD пайплайны для автоматического деплоя в тестовое и продакшн окружение.",
                ],
                stack: "React, TypeScript, React Query, Material UI / Tailwind, Axios, Git.",
            },
            {
                company: "JoyDev, Севастополь",
                role: "Junior Frontend Developer",
                period: "Фев. 2022 – Дек. 2022",
                bullets: [
                    "Проект для объединения людей по интересам для совместного времяпрепровождения, отдыха, занятий спортом и аренды жилья (панель администратора).",
                    "Разработка согласно требованиям дизайна, техническим и бизнес-требованиям: вёрстка по макетам и без, интеграция с backend, интеграции со сторонними библиотеками, настройка, конфигурация, сборка и деплой проекта, написание unit и e2e тестов.",
                ],
                stack: "TypeScript + React + Redux, Jira, Confluence, JavaScript, Webpack, Git, Docker.",
            },
            {
                company: "Everscale project",
                role: "Everscale Developer",
                period: "Дек. 2021 – Фев. 2022",
                bullets: [
                    "Разработал смарт-контракты (роли, пользователи, задачи) и систему DeBot-интерфейсов в Surf для управления проектами и токенами.",
                    "Сделал интеграцию с GitHub/GitLab: Python-сервис принимает webhook-события (например, закрытие pull request) и вызывает методы контракта задачи; реализовал наградную систему на TIP-3.",
                    "Написал скрипты деплоя в devnet, покрыл контракты тестами (TestSuite4), работал через ветки и pull request с code review.",
                ],
                stack: "Solidity (TVM), Everscale, DeBot, TIP-3, Python, TestSuite4, Git.",
            },
        ],
        educationTitle: "Образование",
        education: [
            {
                degree: "Бакалавр",
                program: "Информатика и вычислительная техника",
                school: "Севастопольский государственный университет",
                period: "2019 – 2023",
            },
            {
                degree: "Магистр",
                program: "Информатика и вычислительная техника",
                school: "Севастопольский государственный университет",
                period: "2023 – 2025",
            },
        ],
        coursesTitle: "Курсы",
        courses: [
            {
                name: "GeekBrains — React",
                period: "01.07.2019 – 01.08.2019",
            },
        ],
        skillsTitle: "Навыки и экспертиза",
        skills: [
            "Пишу чистый код, соблюдаю концепт модульной архитектуры. Всегда стремлюсь конструировать эффективные и расширяемые информационные системы.",
            "Соблюдаю рабочий пайплайн, умею выявлять блокеры и технические ограничения.",
            "Активно делюсь опытом и при необходимости эффективно коммуницирую со всеми типами сотрудников в команде/отделе/компании.",
            "Способен оценивать временные затраты и планировать свой рабочий день и рабочий день коллег, за которых несу ответственность.",
            "Отсутствие страха перед сложными задачами, всегда проявляю энтузиазм там, где это необходимо. Также сразу сообщаю об отсутствии/невозможности решения при анализе.",
            "Основная экспертиза: React 16+, Next.js 14+ (App Router, SSR/SSG), TypeScript, JavaScript (ES6+), Redux, Zustand, MobX, TanStack Query (React Query), MUI, Ant Design, Tailwind CSS.",
            "Уверенно работаю с: Vue 2 + Vuetify, React Hook Form + Zod, Storybook, NextAuth, Axios, WebSockets, REST API, 2GIS MapGL / OpenStreetMap, Framer, Webflow + GSAP, Webpack, Docker, CI/CD, Git, unit и e2e тестирование.",
            "Способен работать с: Python, интеграции с GitHub/GitLab API и webhooks, Node.js, Solidity и Everscale (смарт-контракты, DeBot, TIP-3).",
        ],
        stackLabel: "Стек",
        labsTitle: "Навыки → Labs",
        labsHint: "Выберите навыки, чтобы подсветить демо в Labs и поделиться ссылкой.",
    },
    en: {
        name: "Emil Ibraimov",
        role: "Frontend developer (React / Next.js), 4+ years of experience",
        location: "Sevastopol",
        phone: {
            label: "+7 978 820 84 50",
            href: "tel:+79788208450",
        },
        telegram: {
            label: "@tg_emil",
            href: "https://t.me/tg_emil",
        },
        email: {
            label: "emil.ibramovich@gmail.com",
            href: "mailto:emil.ibramovich@gmail.com",
        },
        github: {
            label: "github.com/ibraimov-emil",
            href: "https://github.com/ibraimov-emil",
        },
        aboutTitle: "About",
        about: "Frontend developer (React / Next.js) with 4+ years of experience. I build marketplaces, catalogs, B2B systems, and SEO-critical websites with React and Next.js. I work with maps (2GIS, OSM), authentication, payment integrations, WebSockets, and performance optimization. I take part in API design together with the backend team.",
        experienceTitle: "Experience",
        experience: [
            {
                company: "Multikey Studio",
                role: "Middle Frontend Developer",
                period: "September 2023 – September 2026",
                projects: [
                    {
                        title: "Travel guide service (Next.js 14-16)",
                        bullets: [
                            "Designed the architecture on Next.js App Router, split into providers, contexts, server actions, and client components.",
                            "SSR/SSG for SEO-critical pages; dynamic sitemaps (places, routes, tours, events) refreshed every 24 hours.",
                            "Integrated the 2GIS MapGL API, clustered 10,000+ objects, built custom markers, and optimized rendering with invalidateSize and lazy map initialization.",
                            "Routes module: parsed geometry from the 2GIS Directions API (LINESTRING → coordinates) and displayed routes on the map.",
                            "Implemented authentication with Next Auth, refresh token flow, and protected routes via middleware.",
                            "Optimized catalog loading and performance: code-splitting, memoization, and debounce reduced redundant requests and computations.",
                            "Disabled ISR for dynamic pages and reduced the bundle size.",
                        ],
                        stack: "Next.js (App Router), TypeScript, MUI, 2GIS MapGL API, Next Auth, Axios, Tailwind CSS, OSM.",
                    },
                    {
                        title: "P2P rental marketplace (React SPA)",
                        description: "A platform where users can list and rent items (apartments, equipment, or tools).",
                        bullets: [
                            "Built a complex product/listing filtering system (by price, rating, distance, and attributes).",
                            "Synced filter state with the URL (via query params).",
                            "Used debounce to optimize search requests.",
                            "Developed a multi-step checkout wizard (choose dates → choose extras → enter details → payment).",
                            "Implemented overlapping-date validation so already-booked time cannot be reserved.",
                            "Integrated acquiring (payment widget) and payment status handling.",
                            "Built a chat module between renter and owner over WebSockets.",
                            "Implemented an optimistic UI for sending messages (message appears instantly, delivery check after the server responds).",
                            "Added infinite scroll for message history upward.",
                            "Built a photo upload UI with drag-and-drop reordering and previews.",
                            "Implemented profile editing and a «Favorites» list persisted in the Redux store.",
                        ],
                        stack: "React 18, TypeScript, Redux Toolkit (RTK), React Hook Form, Socket.io (for chat), Yandex Maps API.",
                    },
                    {
                        title: "Electronic product catalog for public procurement in Kazakhstan (Vue 2 + Vuetify)",
                        bullets: [
                            "Maintained and evolved an existing B2B system.",
                            "Developed new modules (reports, new table filters) within the existing architecture.",
                            "Integrated the UI with the Bitrix24 backend via REST API.",
                        ],
                    },
                    {
                        title: "Bali real estate website and marketplace (Framer)",
                        description: "Built and maintained a Framer site — a Bali real estate website and marketplace with map-based listings. A multilingual analytical agency site with a property catalog, filters, an interactive map, and multi-currency support.",
                        bullets: [
                            "Assembled the property catalog (villas, apartments, townhouses, penthouses, land, commercial) with cards and sorting by recency and price.",
                            "Implemented filters by property type, location (20+ Bali districts), number of bedrooms, price, completion date, ownership type (Freehold/Leasehold), and status (off-plan, completed, resale).",
                            "Added an interactive map with properties and island POIs (beaches, hotels, schools, hospitals, attractions) and a list/map toggle.",
                            "Implemented currency switching (IDR, USD, EUR, AUD, plus UAH and RUB in the catalog).",
                            "Designed the home page (key metrics, services, YouTube video, subscription and contact forms).",
                            "The site contains 300+ properties in the catalog.",
                        ],
                    },
                    {
                        title: "Webflow website development and support",
                        bullets: [
                            "Built 10 Webflow websites and maintained 2.",
                            "Used GSAP for interactivity.",
                        ],
                    },
                ],
            },
            {
                company: "Project-based work",
                role: "Middle Frontend Developer",
                period: "Jan 2023 – Aug 2023",
                bullets: [
                    "Developed a CRM system for business process automation (request management, analytics, dashboards).",
                    "Built a UI component library (Storybook) from scratch (buttons, inputs, modals, virtualized tables). This made building new pages 2× faster.",
                    "Implemented complex validated forms (React Hook Form + Zod) with dependent fields (multi-step forms).",
                    "Integrated the frontend with a REST API: axios interceptors, error handling, token refresh, data caching with TanStack Query (React Query).",
                    "Took part in API design with the backend team, which prevented integration issues.",
                    "Set up CI/CD pipelines for automatic deployment to test and production environments.",
                ],
                stack: "React, TypeScript, React Query, Material UI / Tailwind, Axios, Git.",
            },
            {
                company: "JoyDev, Sevastopol",
                role: "Junior Frontend Developer",
                period: "Feb 2022 – Dec 2022",
                bullets: [
                    "A project for bringing people together by interests for spending time, leisure, sports, and housing rental (admin panel).",
                    "Development according to design, technical, and business requirements: coding from mockups and without, backend integration, third-party library integrations, setup, configuration, build and deployment, unit and e2e tests.",
                ],
                stack: "TypeScript + React + Redux, Jira, Confluence, JavaScript, Webpack, Git, Docker.",
            },
            {
                company: "Everscale project",
                role: "Everscale Developer",
                period: "Dec 2021 – Feb 2022",
                bullets: [
                    "Developed smart contracts (roles, users, tasks) and a system of DeBot interfaces in Surf for managing projects and tokens.",
                    "Built GitHub/GitLab integration: a Python service receives webhook events (e.g., pull request closure) and calls task contract methods; implemented a TIP-3 reward system.",
                    "Wrote deployment scripts for devnet, covered contracts with tests (TestSuite4), worked with branches and pull requests with code review.",
                ],
                stack: "Solidity (TVM), Everscale, DeBot, TIP-3, Python, TestSuite4, Git.",
            },
        ],
        educationTitle: "Education",
        education: [
            {
                degree: "Bachelor",
                program: "Informatics and Computer Engineering",
                school: "Sevastopol State University",
                period: "2019 – 2023",
            },
            {
                degree: "Master",
                program: "Informatics and Computer Engineering",
                school: "Sevastopol State University",
                period: "2023 – 2025",
            },
        ],
        coursesTitle: "Courses",
        courses: [
            {
                name: "GeekBrains — React",
                period: "01.07.2019 – 01.08.2019",
            },
        ],
        skillsTitle: "Skills and expertise",
        skills: [
            "I write clean code and follow modular architecture. I always aim to build efficient and extensible information systems.",
            "I follow a working pipeline and can identify blockers and technical constraints.",
            "I actively share experience and communicate effectively with all types of colleagues in a team/department/company.",
            "I can estimate time costs and plan my working day and the working days of colleagues I am responsible for.",
            "No fear of complex tasks; I bring enthusiasm where needed. I also report missing/impossible solutions early during analysis.",
            "Core expertise: React 16+, Next.js 14+ (App Router, SSR/SSG), TypeScript, JavaScript (ES6+), Redux, Zustand, MobX, TanStack Query (React Query), MUI, Ant Design, Tailwind CSS.",
            "Confident with: Vue 2 + Vuetify, React Hook Form + Zod, Storybook, NextAuth, Axios, WebSockets, REST API, 2GIS MapGL / OpenStreetMap, Framer, Webflow + GSAP, Webpack, Docker, CI/CD, Git, unit and e2e testing.",
            "Able to work with: Python, GitHub/GitLab API and webhook integrations, Node.js, Solidity and Everscale (smart contracts, DeBot, TIP-3).",
        ],
        stackLabel: "Stack",
        labsTitle: "Skills → Labs",
        labsHint: "Select skills to highlight matching Labs demos and share a filtered link.",
    },
};

export function getCvContent(locale: Locale): CvContent {
    return CV[locale] ?? CV.en;
}
