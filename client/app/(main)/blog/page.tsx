import React from "react";
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Metadata } from "next";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import { getPosts } from "@/services/post";
import { BlogPostCard } from "@/components/shared/blog-post-card";
import ErrorHandler from "@/components/shared/ErrorHandler";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo";
import { collectionPageSchema, graph } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return buildPageMetadata(locale, "blog", "/blog");
}

export const revalidate = 60;

export default async function BlogPage() {
    const [messages, locale] = await Promise.all([
        getServerTranslations(),
        getServerLocale(),
    ]);
    const t = createServerTranslator(messages);

    let posts;
    let errorMessage: string | null = null;

    try {
        posts = await getPosts();
    } catch (error) {
        errorMessage = error?.toString() ?? t("blog.loadError");
    }

    const items = posts?.data ?? [];

    return (
        <div className="min-h-screen">
            <JsonLd
                data={graph([
                    collectionPageSchema({
                        name: "Blog — frontend notes",
                        description:
                            "Notes on frontend architecture, Next.js App Router, TypeScript and product UI.",
                        path: "/blog",
                        items: items.map((post) => ({
                            name: post.title,
                            path: `/blog/${post.slug}`,
                        })),
                    }),
                ])}
            />
            <Container>
                <section className="mb-12 max-w-3xl space-y-3">
                    <Title text={t("blog.title")} size="2xl" className="font-bold" />
                    <p className="text-lg text-muted-foreground leading-relaxed">
                        {t("blog.description")}
                    </p>
                </section>

                {errorMessage ? (
                    <ErrorHandler error={errorMessage} />
                ) : items.length === 0 ? (
                    <p className="text-muted-foreground max-w-xl">{t("blog.empty")}</p>
                ) : (
                    <div className="max-w-3xl space-y-10">
                        {items.map((post) => (
                            <BlogPostCard key={post.documentId} post={post} locale={locale} />
                        ))}
                    </div>
                )}
            </Container>
        </div>
    );
}
