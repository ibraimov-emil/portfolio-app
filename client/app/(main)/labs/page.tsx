import React from 'react'
import { Title } from "@/components/shared/title";
import { Container } from "@/components/shared/container";
import Filter from "@/components/shared/filter/filter";
import PracticeGroupList from "@/components/shared/practice-group-list";
import { createServerTranslator, getServerTranslations } from "@/lib/server-locale";
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Labs | Emil Ibraimov",
    description: "Interactive frontend demos and practice labs by Emil Ibraimov",
};

export default async function LabsPage() {
    const messages = await getServerTranslations();
    const t = createServerTranslator(messages);

    return (
        <div className="min-h-screen">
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
