import React from 'react'
import type { Metadata } from "next";
import { Title } from "@/components/shared/title";
import { Container } from "@/components/shared/container";
import Filter from "@/components/shared/filter/filter";
import PracticeGroupList from "@/components/shared/practice-group-list";
import { createServerTranslator, getServerLocale, getServerTranslations } from "@/lib/server-locale";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo";
import { collectionPageSchema, graph } from "@/lib/structured-data";
import { PRACTICE_SEO } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return buildPageMetadata(locale, "labs", "/labs");
}

const LAB_ITEMS = [
    { name: "Pirates of the Caribbean", path: "/practice/pirates-of-the-caribbean" },
    { name: "Hogwarts Story Book", path: "/practice/hp-story-book" },
    ...Object.values(PRACTICE_SEO).map((item) => ({
        name: item.title,
        path: item.path,
    })),
];

export default async function LabsPage() {
    const [messages, locale] = await Promise.all([
        getServerTranslations(),
        getServerLocale(),
    ]);
    const t = createServerTranslator(messages);

    return (
        <div className="min-h-screen">
            <JsonLd
                data={graph([
                    collectionPageSchema({
                        name: "Labs — frontend demos",
                        description:
                            "Interactive React and Next.js demos: marketplace, data fetching, realtime chat, AI chat and cinematic themed pages.",
                        path: "/labs",
                        items: LAB_ITEMS,
                    }),
                ])}
            />
            <Container>
                <section className="mb-10 max-w-3xl">
                    <Title text={t('labs.title')} size="2xl" className="font-bold mb-3" />
                    <p className="text-muted-foreground text-lg leading-relaxed">
                        {t('labs.description')}
                    </p>
                </section>
                <section>
                    <div className="grid grid-cols-12 gap-[1.875rem]">
                        <Filter className="xl:col-span-3 col-span-12" />
                        <PracticeGroupList className="xl:col-span-9 col-span-12" />
                    </div>
                </section>
            </Container>
        </div>
    )
}
