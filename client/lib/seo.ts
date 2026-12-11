import type { Metadata } from "next";
import type { Locale } from "@/i18n/config";
import {
    PRACTICE_SEO,
    SEO_COPY,
    SITE,
    SITE_URL,
    type PracticeSeoKey,
    type SeoPageKey,
} from "@/lib/site";

const OG_LOCALES: Record<Locale, string> = {
    en: "en_US",
    ru: "ru_RU",
};

export const OG_IMAGE = {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    alt: "Emil Ibraimov — Frontend developer (React / Next.js)",
};

type ExtraMetadata = Omit<Partial<Metadata>, "openGraph" | "twitter" | "alternates"> & {
    openGraph?: Partial<NonNullable<Metadata["openGraph"]>>;
    twitter?: Partial<NonNullable<Metadata["twitter"]>>;
    alternates?: Partial<NonNullable<Metadata["alternates"]>>;
    canonical?: string;
};

function baseMetadata(
    locale: Locale,
    copy: { title: string; description: string },
    path: string,
    options: { absoluteTitle?: boolean } & ExtraMetadata = {},
): Metadata {
    const { absoluteTitle = false, openGraph, twitter, canonical = path, ...rest } = options;

    return {
        title: absoluteTitle ? { absolute: copy.title } : copy.title,
        description: copy.description,
        alternates: {
            canonical,
            types: {
                "application/rss+xml": `${SITE_URL}/blog/rss.xml`,
            },
        },
        openGraph: {
            type: "website",
            title: copy.title,
            description: copy.description,
            url: path,
            siteName: SITE.name,
            locale: OG_LOCALES[locale],
            images: [OG_IMAGE],
            ...openGraph,
        },
        twitter: {
            card: "summary_large_image",
            title: copy.title,
            description: copy.description,
            images: [OG_IMAGE],
            ...twitter,
        },
        ...rest,
    };
}

/** Metadata for the main static pages, localized from the NEXT_LOCALE cookie. */
export function buildPageMetadata(
    locale: Locale,
    page: SeoPageKey,
    path: string,
    options: ExtraMetadata = {},
): Metadata {
    return baseMetadata(locale, SEO_COPY[locale][page], path, {
        absoluteTitle: page === "home",
        ...options,
    });
}

/** Metadata for the client-rendered practice demos (English by design). */
export function buildPracticeMetadata(
    page: PracticeSeoKey,
    options: ExtraMetadata = {},
): Metadata {
    const copy = PRACTICE_SEO[page];
    return baseMetadata("en", copy, copy.path, options);
}

/** Article metadata for a blog post, with canonical, OG type and author data. */
export function buildPostMetadata(
    post: {
        title: string;
        excerpt?: string | null;
        slug: string;
        publishedAt?: string | null;
        updatedAt?: string | null;
        coverUrl?: string | null;
    },
    options: ExtraMetadata = {},
): Metadata {
    const path = `/blog/${post.slug}`;
    const description = post.excerpt || post.title;
    const { openGraph, twitter, alternates, canonical = path, ...rest } = options;

    return {
        ...rest,
        title: post.title,
        description,
        alternates: {
            canonical,
            types: {
                "application/rss+xml": `${SITE_URL}/blog/rss.xml`,
            },
            ...alternates,
        },
        openGraph: {
            type: "article",
            title: post.title,
            description,
            url: path,
            siteName: SITE.name,
            publishedTime: post.publishedAt || undefined,
            modifiedTime: post.updatedAt || post.publishedAt || undefined,
            authors: [SITE.name],
            // Only define the key when a real cover exists. A present-but-undefined
            // `images` key suppresses the file-based opengraph-image convention.
            ...(post.coverUrl ? {images: [{url: post.coverUrl, alt: post.title}]} : {}),
            ...openGraph,
        },
        twitter: {
            card: "summary_large_image",
            title: post.title,
            description,
            ...twitter,
        },
    };
}
