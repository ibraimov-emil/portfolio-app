import React from "react";
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getPostSlugs } from "@/services/post";
import { Markdown } from "@/components/shared/markdown";
import { formatPostDate } from "@/lib/post-date";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const revalidate = 60;

interface BlogPostPageProps {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const slugs = await getPostSlugs();
    return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
    const { slug } = await params;
    const post = await getPostBySlug(slug).catch(() => null);

    if (!post) {
        return {
            title: "Post | Emil Ibraimov",
        };
    }

    return {
        title: `${post.title} | Emil Ibraimov`,
        description: post.excerpt || post.title,
        openGraph: {
            title: post.title,
            description: post.excerpt || undefined,
            type: "article",
            publishedTime: post.publishedAt || undefined,
            images: post.cover?.url
                ? [`${process.env.NEXT_PUBLIC_API_URL_IMAGE}${post.cover.url}`]
                : undefined,
        },
    };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
    const { slug } = await params;
    const [messages, locale] = await Promise.all([
        getServerTranslations(),
        getServerLocale(),
    ]);
    const t = createServerTranslator(messages);

    const post = await getPostBySlug(slug).catch(() => null);
    if (!post) {
        notFound();
    }

    const coverUrl = post.cover?.url
        ? `${process.env.NEXT_PUBLIC_API_URL_IMAGE}${post.cover.url}`
        : null;

    return (
        <article className="min-h-screen">
            <Container>
                <div className="max-w-3xl mx-auto space-y-8">
                    <Button asChild variant="ghost" size="sm" className="-ml-2">
                        <Link href="/blog">
                            <ArrowLeft className="w-4 h-4" />
                            {t("blog.back")}
                        </Link>
                    </Button>

                    <header className="space-y-4">
                        {post.publishedAt && (
                            <time
                                dateTime={post.publishedAt}
                                className="text-xs uppercase tracking-wider text-muted-foreground"
                            >
                                {formatPostDate(post.publishedAt, locale)}
                            </time>
                        )}
                        <Title text={post.title} size="2xl" className="font-bold tracking-tight" />
                        {post.excerpt && (
                            <p className="text-lg text-muted-foreground leading-relaxed">
                                {post.excerpt}
                            </p>
                        )}
                    </header>

                    {coverUrl && (
                        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-muted">
                            <Image
                                src={coverUrl}
                                alt={post.cover?.alternativeText || post.title}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 100vw, 768px"
                                priority
                            />
                        </div>
                    )}

                    <Markdown content={post.body || ""} />
                </div>
            </Container>
        </article>
    );
}
