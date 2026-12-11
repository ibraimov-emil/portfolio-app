import React from 'react'
import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Metadata } from "next";
import { getServerLocale } from "@/lib/server-locale";
import { getCvContent } from "@/data/cv";
import { Github, Mail, MapPin, Phone, Send } from "lucide-react";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo";
import { graph, personSchema, resumePageSchema } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    return buildPageMetadata(locale, "cv", "/cv");
}

export const dynamic = 'force-dynamic'

const contactLinkClass =
    "inline-flex items-center gap-1.5 underline underline-offset-4 decoration-muted-foreground/40 hover:text-foreground hover:decoration-foreground";

export default async function ResumePage() {
    const locale = await getServerLocale();
    const cv = getCvContent(locale);

    return (
        <div className="min-h-screen">
            <JsonLd data={graph([personSchema(locale), resumePageSchema(locale)])} />
            <Container>
                <header className="mb-12 max-w-4xl space-y-4">
                    <div className="space-y-2">
                        <Title text={cv.name} size="2xl" className="font-bold" />
                        <p className="text-lg text-muted-foreground">{cv.role}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 shrink-0" />
                            {cv.location}
                        </span>
                        <a href={cv.phone.href} className={contactLinkClass}>
                            <Phone className="h-4 w-4 shrink-0" />
                            {cv.phone.label}
                        </a>
                        <a
                            href={cv.telegram.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={contactLinkClass}
                        >
                            <Send className="h-4 w-4 shrink-0" />
                            {cv.telegram.label}
                        </a>
                        <a href={cv.email.href} className={contactLinkClass}>
                            <Mail className="h-4 w-4 shrink-0" />
                            {cv.email.label}
                        </a>
                        <a
                            href={cv.github.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={contactLinkClass}
                        >
                            <Github className="h-4 w-4 shrink-0" />
                            {cv.github.label}
                        </a>
                    </div>
                </header>

                <section className="mb-12 max-w-4xl space-y-3">
                    <Title text={cv.aboutTitle} size="lg" className="font-semibold" />
                    <p className="text-muted-foreground leading-relaxed">{cv.about}</p>
                </section>

                <section className="mb-12 max-w-4xl space-y-8">
                    <Title text={cv.experienceTitle} size="lg" className="font-semibold" />
                    {cv.experience.map((job) => (
                        <article
                            key={`${job.company}-${job.period}`}
                            className="space-y-3 border-l-2 border-border pl-4"
                        >
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold">{job.company}</h3>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        {job.role}
                                    </p>
                                </div>
                                <span className="text-sm text-muted-foreground shrink-0">
                                    {job.period}
                                </span>
                            </div>

                            {job.summary && (
                                <p className="text-muted-foreground leading-relaxed">{job.summary}</p>
                            )}

                            {job.bullets && (
                                <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                                    {job.bullets.map((bullet) => (
                                        <li key={bullet} className="leading-relaxed">{bullet}</li>
                                    ))}
                                </ul>
                            )}

                            {job.projects && (
                                <div className="space-y-5 pt-1">
                                    {job.projects.map((project, index) => (
                                        <div key={project.title} className="space-y-2">
                                            <h4 className="font-semibold">
                                                {index + 1}. {project.title}
                                            </h4>
                                            {project.description && (
                                                <p className="text-sm text-muted-foreground leading-relaxed">
                                                    {project.description}
                                                </p>
                                            )}
                                            <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                                                {project.bullets.map((bullet) => (
                                                    <li key={bullet} className="leading-relaxed">{bullet}</li>
                                                ))}
                                            </ul>
                                            {project.stack && (
                                                <p className="text-sm leading-relaxed">
                                                    <span className="font-medium text-foreground">
                                                        {cv.stackLabel}:{' '}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {project.stack}
                                                    </span>
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {job.stack && (
                                <p className="text-sm leading-relaxed">
                                    <span className="font-medium text-foreground">
                                        {cv.stackLabel}:{' '}
                                    </span>
                                    <span className="text-muted-foreground">{job.stack}</span>
                                </p>
                            )}
                        </article>
                    ))}
                </section>

                <section className="mb-12 max-w-4xl space-y-3">
                    <Title text={cv.educationTitle} size="lg" className="font-semibold" />
                    <ul className="space-y-4">
                        {cv.education.map((item) => (
                            <li key={`${item.degree}-${item.period}`}>
                                <p className="font-medium">
                                    {item.degree} — {item.program}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                    {item.school} · {item.period}
                                </p>
                            </li>
                        ))}
                    </ul>
                </section>

                {cv.courses.length > 0 && (
                    <section className="mb-12 max-w-4xl space-y-3">
                        <Title text={cv.coursesTitle} size="lg" className="font-semibold" />
                        <ul className="space-y-2 text-muted-foreground">
                            {cv.courses.map((course) => (
                                <li key={course.name}>
                                    <span className="text-foreground">{course.name}</span>
                                    {' · '}
                                    {course.period}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <section className="mb-16 max-w-4xl space-y-3">
                    <Title text={cv.skillsTitle} size="lg" className="font-semibold" />
                    <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                        {cv.skills.map((skill) => (
                            <li key={skill} className="leading-relaxed">{skill}</li>
                        ))}
                    </ul>
                </section>
            </Container>
        </div>
    )
}
