"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MarkdownProps {
    content: string;
    className?: string;
}

export function Markdown({ content, className }: MarkdownProps) {
    return (
        <div
            className={cn(
                "space-y-4 text-base leading-relaxed text-foreground/90",
                "[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight",
                "[&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:pt-4",
                "[&_h3]:text-xl [&_h3]:font-semibold [&_h3]:pt-2",
                "[&_p]:text-muted-foreground [&_p]:leading-relaxed",
                "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4",
                "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ul]:text-muted-foreground",
                "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_ol]:text-muted-foreground",
                "[&_blockquote]:border-l-2 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
                "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm",
                "[&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-4 [&_pre]:text-sm",
                "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
                "[&_img]:rounded-lg [&_img]:max-w-full",
                "[&_hr]:border-border",
                className
            )}
        >
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
        </div>
    );
}
