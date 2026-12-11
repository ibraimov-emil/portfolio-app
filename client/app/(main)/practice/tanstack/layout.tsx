import type React from 'react';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { buildPracticeMetadata } from '@/lib/seo';
import { graph, webApplicationSchema } from '@/lib/structured-data';
import { PRACTICE_SEO } from '@/lib/site';
import { TanstackProviders } from './providers';

export const metadata: Metadata = buildPracticeMetadata('tanstack');

export default function TanstackLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <TanstackProviders>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: PRACTICE_SEO.tanstack.title,
                        description: PRACTICE_SEO.tanstack.description,
                        path: PRACTICE_SEO.tanstack.path,
                    }),
                ])}
            />
            {children}
        </TanstackProviders>
    );
}
