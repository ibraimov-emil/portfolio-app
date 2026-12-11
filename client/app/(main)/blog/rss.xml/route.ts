import { getPosts } from "@/services/post";
import { SITE, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

function escapeXml(value: string) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

export async function GET() {
    let posts: Awaited<ReturnType<typeof getPosts>>["data"] = [];
    try {
        posts = (await getPosts()).data ?? [];
    } catch {
        posts = [];
    }

    const items = posts
        .filter((post) => Boolean(post.slug))
        .map((post) => {
            const url = `${SITE_URL}/blog/${post.slug}`;
            const published = post.publishedAt || post.updatedAt;
            return [
                "<item>",
                `<title>${escapeXml(post.title)}</title>`,
                `<link>${escapeXml(url)}</link>`,
                `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
                `<description>${escapeXml(post.excerpt || post.title)}</description>`,
                published ? `<pubDate>${new Date(published).toUTCString()}</pubDate>` : "",
                "</item>",
            ]
                .filter(Boolean)
                .join("");
        })
        .join("");

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        "<channel>",
        `<title>${escapeXml(`${SITE.name} — Blog`)}</title>`,
        `<link>${SITE_URL}/blog</link>`,
        `<description>${escapeXml(
            "Notes on frontend architecture, Next.js, TypeScript and product UI.",
        )}</description>`,
        "<language>en</language>",
        `<atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml"/>`,
        items,
        "</channel>",
        "</rss>",
    ].join("");

    return new Response(xml, {
        headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
        },
    });
}
