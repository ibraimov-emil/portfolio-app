import React from 'react'
import { Title } from "@/components/shared/title";
import { Container } from "@/components/shared/container";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getPosts } from "@/services/post";
import { BlogPostCard } from "@/components/shared/blog-post-card";

export const revalidate = 60;

export default async function Page() {
    const [messages, locale] = await Promise.all([
        getServerTranslations(),
        getServerLocale(),
    ]);
    const t = createServerTranslator(messages);

    let latestPosts: Awaited<ReturnType<typeof getPosts>>["data"] = [];
    try {
        const posts = await getPosts({ pageSize: 2 });
        latestPosts = posts.data ?? [];
    } catch {
        latestPosts = [];
    }

    return (
        <div className="min-h-[70vh]">
            <Container className="pt-16 pb-32">
                <section className="max-w-3xl mx-auto text-center space-y-8">
                    <div className="space-y-4">
                        <Title
                            text={t('main.title')}
                            size="2xl"
                            className="font-bold tracking-tight"
                        />
                        <p className="text-lg md:text-xl text-muted-foreground font-medium">
                            {t('main.role')}
                        </p>
                        <p className="text-base md:text-lg text-muted-foreground leading-relaxed whitespace-pre-line">
                            {t('main.description')}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3">
                        <Button asChild size="lg">
                            <Link href="/labs">
                                {t('main.ctaLabs')}
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href="/blog">{t('main.ctaBlog')}</Link>
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <Link href="/cv">{t('main.ctaResume')}</Link>
                        </Button>
                        <Button asChild size="lg" variant="ghost">
                            <Link href="/about">{t('main.ctaAbout')}</Link>
                        </Button>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <Button asChild variant="secondary" size="sm">
                            <Link href="/tools">
                                {t('main.ctaTools')}
                                <span className="text-xs opacity-70">· {t('main.soon')}</span>
                            </Link>
                        </Button>
                    </div>

                    <p className="text-sm text-muted-foreground max-w-xl mx-auto pt-4">
                        {t('main.sectionsHint')}
                    </p>
                </section>

                {latestPosts.length > 0 && (
                    <section className="max-w-3xl mx-auto mt-20 space-y-8">
                        <div className="flex items-end justify-between gap-4">
                            <Title text={t('blog.latest')} size="lg" className="font-semibold" />
                            <Link
                                href="/blog"
                                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                            >
                                {t('blog.viewAll')}
                            </Link>
                        </div>
                        <div className="space-y-10 text-left">
                            {latestPosts.map((post) => (
                                <BlogPostCard key={post.documentId} post={post} locale={locale} />
                            ))}
                        </div>
                    </section>
                )}
            </Container>
        </div>
    )
}
