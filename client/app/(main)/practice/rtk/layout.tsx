import type React from 'react';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { buildPracticeMetadata } from '@/lib/seo';
import { graph, webApplicationSchema } from '@/lib/structured-data';
import { PRACTICE_SEO } from '@/lib/site';

export const metadata: Metadata = buildPracticeMetadata('rtk');

export default function RTKLayout({
                                      children,
                                  }: {
    children: React.ReactNode;
}) {
    return (
        <>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: PRACTICE_SEO.rtk.title,
                        description: PRACTICE_SEO.rtk.description,
                        path: PRACTICE_SEO.rtk.path,
                        genre: 'BusinessApplication',
                    }),
                ])}
            />
            {children}
        </>
    );
}
