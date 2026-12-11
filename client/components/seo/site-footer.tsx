"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Github, Mail, Send } from "lucide-react";

import { Container } from "@/components/shared/container";

const FOOTER_LINKS = [
    { key: "home", href: "/" },
    { key: "labs", href: "/labs" },
    { key: "blog", href: "/blog" },
    { key: "tools", href: "/tools" },
    { key: "about", href: "/about" },
    { key: "resume", href: "/cv" },
] as const;

/**
 * Compact site footer with plain-text links to every top-level section.
 *
 * Icon-only navigation is hard for crawlers to interpret, so this gives search
 * engines (and people) descriptive anchors for the main sections — one of the
 * signals behind sitelinks. Hidden on the immersive /practice pages.
 */
export function SiteFooter() {
    const pathname = usePathname();
    const t = useTranslations("navbar");
    const tFooter = useTranslations("footer");

    if (pathname.startsWith("/practice")) {
        return null;
    }

    return (
        <footer className="mt-16 border-t border-border/60 bg-background/40">
            <Container className="flex flex-col gap-6 py-8 pb-24 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Emil Ibraimov</p>
                    <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                        {tFooter("tagline")}
                    </p>
                </div>

                <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {FOOTER_LINKS.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                            {t(link.key)}
                        </Link>
                    ))}
                </nav>

                <div className="flex items-center gap-3">
                    <a
                        href="https://github.com/ibraimov-emil"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub"
                        className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <Github className="h-4 w-4" />
                    </a>
                    <a
                        href="https://t.me/tg_emil"
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Telegram"
                        className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <Send className="h-4 w-4" />
                    </a>
                    <a
                        href="mailto:emil.ibramovich@gmail.com"
                        aria-label="Email"
                        className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <Mail className="h-4 w-4" />
                    </a>
                </div>
            </Container>
        </footer>
    );
}
