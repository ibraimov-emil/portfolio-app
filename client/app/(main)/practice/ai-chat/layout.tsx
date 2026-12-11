import type React from 'react';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { buildPracticeMetadata } from '@/lib/seo';
import { graph, webApplicationSchema } from '@/lib/structured-data';
import { PRACTICE_SEO } from '@/lib/site';

export const metadata: Metadata = buildPracticeMetadata('ai-chat');

export default function AiChatLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: PRACTICE_SEO['ai-chat'].title,
                        description: PRACTICE_SEO['ai-chat'].description,
                        path: PRACTICE_SEO['ai-chat'].path,
                        genre: 'CommunicationApplication',
                    }),
                ])}
            />
            {children}
        </>
    );
}
