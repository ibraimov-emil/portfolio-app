import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { PostItem } from "@/types/post";
import { formatPostDate } from "@/lib/post-date";

interface BlogPostCardProps {
    post: PostItem;
}

export function BlogPostCard({ post }: BlogPostCardProps) {
    const coverUrl = post.cover?.url
        ? `${process.env.NEXT_PUBLIC_API_URL_IMAGE}${post.cover.url}`
        : null;

    return (
        <article className="group border-b border-border pb-8 last:border-b-0">
            <Link href={`/blog/${post.slug}`} className="block space-y-4">
                {coverUrl && (
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg bg-muted">
                        <Image
                            src={coverUrl}
                            alt={post.cover?.alternativeText || post.title}
                            fill
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                            sizes="(max-width: 768px) 100vw, 720px"
                        />
                    </div>
                )}
                <div className="space-y-2">
                    {post.publishedAt && (
                        <time
                            dateTime={post.publishedAt}
                            className="text-xs uppercase tracking-wider text-muted-foreground"
                        >
                            {formatPostDate(post.publishedAt)}
                        </time>
                    )}
                    <h2 className="text-2xl font-semibold tracking-tight group-hover:text-primary transition-colors">
                        {post.title}
                    </h2>
                    {post.excerpt && (
                        <p className="text-muted-foreground leading-relaxed line-clamp-3">
                            {post.excerpt}
                        </p>
                    )}
                </div>
            </Link>
        </article>
    );
}
