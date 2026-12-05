import React from 'react'
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { createServerTranslator, getServerTranslations } from "@/lib/server-locale";

export const metadata: Metadata = {
    title: "About | Emil Ibraimov",
    description: "About Emil Ibraimov — Frontend developer (React / Next.js)",
};

export default async function AboutPage() {
    const messages = await getServerTranslations();
    const t = createServerTranslator(messages);

    const focuses = [
        { title: t('about.focus1Title'), text: t('about.focus1Text') },
        { title: t('about.focus2Title'), text: t('about.focus2Text') },
        { title: t('about.focus3Title'), text: t('about.focus3Text') },
    ];

    return (
        <div className="min-h-screen">
            <Container>
                <section className="mb-16 max-w-3xl">
                    <Title text={t('about.title')} size="2xl" className="font-bold mb-4" />
                    <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
                        {t('about.lead')}
                    </p>
                </section>

                <section className="mb-16 grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-5xl">
                    <div className="space-y-4">
                        <Title text={t('about.bioTitle')} size="lg" className="font-semibold" />
                        <p className="text-muted-foreground leading-relaxed">{t('about.bio1')}</p>
                        <p className="text-muted-foreground leading-relaxed">{t('about.bio2')}</p>
                    </div>
                    <div className="space-y-4">
                        <Title text={t('about.focusTitle')} size="lg" className="font-semibold" />
                        <ul className="space-y-4">
                            {focuses.map((item) => (
                                <li key={item.title} className="border-l-2 border-primary/40 pl-4">
                                    <h3 className="font-semibold mb-1">{item.title}</h3>
                                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section className="mb-16 max-w-3xl space-y-3">
                    <Title text={t('about.contactTitle')} size="lg" className="font-semibold" />
                    <p className="text-muted-foreground">{t('about.contactText')}</p>
                    <p className="text-sm text-muted-foreground">
                        Telegram{' '}
                        <a className="underline underline-offset-4 hover:text-foreground" href="https://t.me/tg_emil" target="_blank" rel="noopener noreferrer">
                            @tg_emil
                        </a>
                        {' · '}
                        <a className="underline underline-offset-4 hover:text-foreground" href="mailto:emil.ibramovich@gmail.com">
                            emil.ibramovich@gmail.com
                        </a>
                        {' · '}
                        <a className="underline underline-offset-4 hover:text-foreground" href="https://github.com/ibraimov-emil" target="_blank" rel="noopener noreferrer">
                            GitHub
                        </a>
                    </p>
                </section>

                <section className="flex flex-wrap gap-3 pb-8">
                    <Button asChild size="lg">
                        <Link href="/labs">
                            {t('about.labsCta')}
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline">
                        <Link href="/cv">{t('about.resumeCta')}</Link>
                    </Button>
                </section>
            </Container>
        </div>
    )
}
