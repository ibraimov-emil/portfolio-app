import React from 'react'
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return buildPageMetadata(locale, "tools", "/tools");
}

export default async function ToolsPage() {
    const messages = await getServerTranslations();
    const t = createServerTranslator(messages);

    return (
        <div className="min-h-[60vh] flex items-center">
            <Container>
                <div className="max-w-xl mx-auto text-center space-y-6">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                        {t('comingSoon.badge')}
                    </p>
                    <Title text={t('comingSoon.toolsTitle')} size="2xl" className="font-bold" />
                    <p className="text-muted-foreground leading-relaxed">
                        {t('comingSoon.toolsText')}
                    </p>
                    <Button asChild>
                        <Link href="/tools/tracker">{t('comingSoon.openTracker')}</Link>
                    </Button>
                    <div>
                        <Button asChild variant="ghost">
                            <Link href="/">{t('comingSoon.backHome')}</Link>
                        </Button>
                    </div>
                </div>
            </Container>
        </div>
    )
}
