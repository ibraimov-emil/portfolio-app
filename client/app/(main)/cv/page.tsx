import React, { Suspense } from 'react'
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import Filter from "@/components/shared/filter/filter";
import PracticeGroupList from "@/components/shared/practice-group-list";
import { getSkills } from "@/services/skill";
import { Metadata } from "next";
import ShareResumeButtonWrapper from "@/components/shared/share-resume-button-wrapper";
import SelectedSkillsSummary from "@/components/shared/selected-skills-summary";
import ErrorHandler from "@/components/shared/ErrorHandler";
import { createServerTranslator, getServerTranslations } from "@/lib/server-locale";
import Link from "next/link";

export const metadata: Metadata = {
    title: "Resume | Emil Ibraimov",
    description: "Emil Ibraimov — Frontend developer (React / Next.js) resume",
};

export const dynamic = 'force-dynamic'

async function SelectedSkillsSummaryServer() {
    try {
        const skills = await getSkills()
        return <SelectedSkillsSummary skills={skills} />
    } catch (error) {
        return <ErrorHandler error={error?.toString()} />
    }
}

function splitBullets(value: string) {
    return value.split('|').map((item) => item.trim()).filter(Boolean)
}

export default async function ResumePage() {
    const messages = await getServerTranslations();
    const t = createServerTranslator(messages);

    const experiences = [
        {
            role: t('cv.exp1Role'),
            period: t('cv.exp1Period'),
            company: t('cv.exp1Company'),
            bullets: splitBullets(t('cv.exp1Bullets')),
        },
        {
            role: t('cv.exp2Role'),
            period: t('cv.exp2Period'),
            company: t('cv.exp2Company'),
            bullets: splitBullets(t('cv.exp2Bullets')),
        },
        {
            role: t('cv.exp3Role'),
            period: t('cv.exp3Period'),
            company: t('cv.exp3Company'),
            bullets: splitBullets(t('cv.exp3Bullets')),
        },
        {
            role: t('cv.exp4Role'),
            period: t('cv.exp4Period'),
            company: t('cv.exp4Company'),
            bullets: splitBullets(t('cv.exp4Bullets')),
        },
    ];

    return (
        <div className="min-h-screen">
            <Container>
                <header className="mb-12 max-w-3xl space-y-3">
                    <Title text={t('cv.title')} size="2xl" className="font-bold" />
                    <p className="text-lg text-muted-foreground">{t('cv.subtitle')}</p>
                    <p className="text-sm text-muted-foreground">{t('cv.contacts')}</p>
                    <Suspense fallback={null}>
                        <ShareResumeButtonWrapper />
                    </Suspense>
                </header>

                <section className="mb-12 max-w-3xl space-y-3">
                    <Title text={t('cv.summaryTitle')} size="lg" className="font-semibold" />
                    <p className="text-muted-foreground leading-relaxed">{t('cv.summary')}</p>
                </section>

                <section className="mb-12 max-w-3xl space-y-8">
                    <Title text={t('cv.experienceTitle')} size="lg" className="font-semibold" />
                    {experiences.map((job) => (
                        <article key={`${job.company}-${job.period}`} className="space-y-2 border-l-2 border-border pl-4">
                            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                                <h3 className="font-semibold text-lg">{job.role}</h3>
                                <span className="text-sm text-muted-foreground shrink-0">{job.period}</span>
                            </div>
                            <p className="text-sm font-medium text-muted-foreground">{job.company}</p>
                            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                                {job.bullets.map((bullet) => (
                                    <li key={bullet} className="leading-relaxed">{bullet}</li>
                                ))}
                            </ul>
                        </article>
                    ))}
                </section>

                <section className="mb-12 max-w-3xl space-y-3">
                    <Title text={t('cv.educationTitle')} size="lg" className="font-semibold" />
                    <ul className="space-y-2 text-muted-foreground">
                        <li>{t('cv.edu1')}</li>
                        <li>{t('cv.edu2')}</li>
                    </ul>
                </section>

                <section className="mb-16 max-w-3xl space-y-3">
                    <Title text={t('cv.skillsTitle')} size="lg" className="font-semibold" />
                    <p className="text-muted-foreground leading-relaxed">{t('cv.skillsCore')}</p>
                    <p className="text-sm text-muted-foreground">{t('cv.skillsAlso')}</p>
                    <p className="text-sm pt-2">
                        <Link href="/labs" className="underline underline-offset-4 hover:text-foreground">
                            Labs
                        </Link>
                    </p>
                </section>

                <section className="border-t border-border pt-12">
                    <div className="mb-8 max-w-3xl space-y-2">
                        <Title text={t('cv.labsTitle')} size="lg" className="font-semibold" />
                        <p className="text-muted-foreground">{t('cv.labsHint')}</p>
                    </div>
                    <div className="grid grid-cols-12 gap-[1.875rem] mb-12">
                        <div className="xl:col-span-3 col-span-12">
                            <Filter />
                        </div>
                        <div className="xl:col-span-9 col-span-12">
                            <PracticeGroupList />
                        </div>
                    </div>
                    <Suspense fallback={null}>
                        <SelectedSkillsSummaryServer />
                    </Suspense>
                </section>
            </Container>
        </div>
    )
}
