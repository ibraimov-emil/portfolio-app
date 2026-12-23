import type { Locale } from "@/i18n/config";
import { absoluteUrl, SITE, SITE_URL } from "@/lib/site";

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const LANGUAGE_NAMES: Record<Locale, string> = {
    en: "en-US",
    ru: "ru-RU",
};

const PERSON_DESCRIPTION: Record<Locale, string> = {
    en: "Frontend developer with 4+ years in React and Next.js. Builds marketplaces, catalogs, map products and SEO-critical sites.",
    ru: "Frontend-разработчик с опытом 4+ года на React и Next.js. Делает маркетплейсы, каталоги, продукты с картами и SEO-критичные сайты.",
};

const KNOWS_ABOUT = [
    "React",
    "Next.js",
    "TypeScript",
    "TanStack Query",
    "Redux Toolkit",
    "Zustand",
    "Tailwind CSS",
    "WebSockets",
    "REST",
    "2GIS MapGL",
    "OpenStreetMap",
    "Docker",
    "CI/CD",
];

export function personSchema(locale: Locale) {
    return {
        "@type": "Person",
        "@id": PERSON_ID,
        name: SITE.name,
        alternateName: [...SITE.alternateNames],
        url: SITE_URL,
        jobTitle: SITE.jobTitle[locale],
        description: PERSON_DESCRIPTION[locale],
        email: `mailto:${SITE.email}`,
        address: {
            "@type": "PostalAddress",
            addressLocality: SITE.location[locale],
        },
        sameAs: [SITE.github, SITE.telegram],
        knowsAbout: KNOWS_ABOUT,
        knowsLanguage: [
            { "@type": "Language", name: "Russian" },
            { "@type": "Language", name: "English" },
        ],
    };
}

export function websiteSchema(locale: Locale) {
    return {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: SITE_URL,
        name: SITE.name,
        alternateName: [...SITE.alternateNames],
        description:
            locale === "ru"
                ? "Портфолио, Labs, блог и инструменты frontend-разработчика."
                : "Portfolio, Labs, blog and tools of a frontend developer.",
        inLanguage: LANGUAGE_NAMES[locale],
        publisher: { "@id": PERSON_ID },
    };
}

export function profilePageSchema(locale: Locale) {
    return {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profile`,
        url: SITE_URL,
        name: `${SITE.name} — ${SITE.role[locale]}`,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: LANGUAGE_NAMES[locale],
    };
}

/** ItemList of the main sections, exposed as SiteNavigationElement entries. */
export function siteNavigationSchema(locale: Locale) {
    const labels =
        locale === "ru"
            ? {
                  labs: "Labs — фронтенд-демо",
                  blog: "Блог о фронтенде",
                  tools: "Инструменты и трекер времени",
                  cv: "Резюме",
                  about: "Обо мне",
              }
            : {
                  labs: "Labs — frontend demos",
                  blog: "Frontend blog",
                  tools: "Tools and time tracker",
                  cv: "Resume",
                  about: "About",
              };

    const items = [
        { name: labels.labs, path: "/labs" },
        { name: labels.blog, path: "/blog" },
        { name: labels.tools, path: "/tools" },
        { name: labels.cv, path: "/cv" },
        { name: labels.about, path: "/about" },
        {
            name: locale === "ru" ? "Страницы в киноэстетике" : "Themed film pages",
            path: "/practice/pirates-of-the-caribbean",
        },
    ];

    return {
        "@type": "ItemList",
        "@id": `${SITE_URL}/#navigation`,
        name: locale === "ru" ? "Разделы сайта" : "Site sections",
        itemListElement: items.map((item, index) => ({
            "@type": "SiteNavigationElement",
            position: index + 1,
            name: item.name,
            url: absoluteUrl(item.path),
        })),
    };
}

export function aboutPageSchema(locale: Locale) {
    return {
        "@type": "AboutPage",
        "@id": `${absoluteUrl("/about")}#about`,
        url: absoluteUrl("/about"),
        name: `${locale === "ru" ? "Обо мне" : "About"} — ${SITE.name}`,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: LANGUAGE_NAMES[locale],
    };
}

export function resumePageSchema(locale: Locale) {
    return {
        "@type": "ProfilePage",
        "@id": `${absoluteUrl("/cv")}#resume`,
        url: absoluteUrl("/cv"),
        name: `${locale === "ru" ? "Резюме" : "Resume"} — ${SITE.name}`,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": PERSON_ID },
        inLanguage: LANGUAGE_NAMES[locale],
    };
}

export function collectionPageSchema(options: {
    name: string;
    description?: string;
    path: string;
    items?: Array<{ name: string; path: string }>;
}) {
    const { name, description, path, items } = options;
    return {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(path)}#collection`,
        url: absoluteUrl(path),
        name,
        description,
        isPartOf: { "@id": WEBSITE_ID },
        ...(items && items.length > 0
            ? {
                  mainEntity: {
                      "@type": "ItemList",
                      numberOfItems: items.length,
                      itemListElement: items.map((item, index) => ({
                          "@type": "ListItem",
                          position: index + 1,
                          name: item.name,
                          url: absoluteUrl(item.path),
                      })),
                  },
              }
            : {}),
    };
}

export function breadcrumbSchema(items: Array<{ name: string; path: string }>) {
    return {
        "@type": "BreadcrumbList",
        "@id": `${absoluteUrl(items[items.length - 1]?.path || "/")}#breadcrumb`,
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: absoluteUrl(item.path),
        })),
    };
}

export function blogPostingSchema(
    post: {
        title: string;
        excerpt?: string | null;
        slug: string;
        body?: string | null;
        publishedAt?: string | null;
        updatedAt?: string | null;
        coverUrl?: string | null;
    },
    locale: Locale,
) {
    return {
        "@type": "BlogPosting",
        "@id": `${absoluteUrl(`/blog/${post.slug}`)}#article`,
        headline: post.title,
        description: post.excerpt || post.title,
        url: absoluteUrl(`/blog/${post.slug}`),
        datePublished: post.publishedAt || undefined,
        dateModified: post.updatedAt || post.publishedAt || undefined,
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        image: post.coverUrl || undefined,
        inLanguage: LANGUAGE_NAMES[locale],
        isPartOf: { "@id": WEBSITE_ID },
        mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    };
}

export function webApplicationSchema(options: {
    name: string;
    description: string;
    path: string;
    genre?: string;
    features?: string[];
}) {
    return {
        "@type": "WebApplication",
        "@id": `${absoluteUrl(options.path)}#app`,
        name: options.name,
        description: options.description,
        url: absoluteUrl(options.path),
        applicationCategory: options.genre || "EducationalApplication",
        operatingSystem: "Any",
        ...(options.features && options.features.length > 0
            ? { featureList: options.features }
            : {}),
        isPartOf: { "@id": WEBSITE_ID },
        author: { "@id": PERSON_ID },
    };
}

/** Wrap any schemas into a single JSON-LD @graph document. */
export function graph(schemas: Array<Record<string, unknown>>) {
    return {
        "@context": "https://schema.org",
        "@graph": schemas,
    };
}
