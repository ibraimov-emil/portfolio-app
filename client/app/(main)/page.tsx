import React from 'react'
import type { Metadata } from "next";
import { Title } from "@/components/shared/title";
import { Container } from "@/components/shared/container";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getPosts } from "@/services/post";
import { BlogPostCard } from "@/components/shared/blog-post-card";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo";
import { graph, personSchema, profilePageSchema, siteNavigationSchema, websiteSchema } from "@/lib/structured-data";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return buildPageMetadata(locale, "home", "/");
}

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

    const sections = [
        { href: "/labs", title: t('navbar.labs'), text: t('main.exploreLabs') },
        { href: "/blog", title: t('navbar.blog'), text: t('main.exploreBlog') },
        { href: "/tools", title: t('navbar.tools'), text: t('main.exploreTools') },
        { href: "/cv", title: t('navbar.resume'), text: t('main.exploreCv') },
        { href: "/about", title: t('navbar.about'), text: t('main.exploreAbout') },
        { href: "/practice/pirates-of-the-caribbean", title: t('main.exploreThemesTitle'), text: t('main.exploreThemes') },
    ];

    return (
        <div className="min-h-[70vh]">
            <JsonLd data={graph([personSchema(locale), websiteSchema(locale), profilePageSchema(locale), siteNavigationSchema(locale)])} />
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
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </Button>
                    </div>

                    <p className="text-sm text-muted-foreground max-w-xl mx-auto pt-4">
                        {t('main.sectionsHint')}
                    </p>
                </section>

                <section className="max-w-5xl mx-auto mt-20 space-y-6">
                    <Title text={t('main.exploreTitle')} size="lg" className="font-semibold" />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {sections.map((section) => (
                            <Link
                                key={section.href}
                                href={section.href}
                                className="group rounded-lg border border-border/70 bg-card/40 p-5 transition-colors hover:border-primary/50 hover:bg-card"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <span className="font-medium">{section.title}</span>
                                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                                </div>
                                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                                    {section.text}
                                </p>
                            </Link>
                        ))}
                    </div>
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
