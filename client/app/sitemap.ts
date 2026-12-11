import type { MetadataRoute } from "next";

import { getPosts } from "@/services/post";
import { SITEMAP_ROUTES, SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticRoutes: MetadataRoute.Sitemap = SITEMAP_ROUTES.map((route) => ({
        url: `${SITE_URL}${route.path}`,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
    }));

    let postRoutes: MetadataRoute.Sitemap = [];
    try {
        const posts = (await getPosts()).data ?? [];
        postRoutes = posts
            .filter((post) => Boolean(post.slug))
            .map((post) => ({
                url: `${SITE_URL}/blog/${post.slug}`,
                lastModified: post.updatedAt || post.publishedAt || undefined,
                changeFrequency: "monthly" as const,
                priority: 0.7,
            }));
    } catch {
        // Strapi may be unavailable at build time; the static routes still ship.
        postRoutes = [];
    }

    return [...staticRoutes, ...postRoutes];
}
