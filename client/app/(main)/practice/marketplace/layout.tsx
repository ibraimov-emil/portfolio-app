import type React from 'react';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { buildPracticeMetadata } from '@/lib/seo';
import { graph, webApplicationSchema } from '@/lib/structured-data';
import { PRACTICE_SEO } from '@/lib/site';
import { MarketplaceShell } from './marketplace-shell';

export const metadata: Metadata = buildPracticeMetadata('marketplace');

export default function MarketplaceLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <MarketplaceShell>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: PRACTICE_SEO.marketplace.title,
                        description: PRACTICE_SEO.marketplace.description,
                        path: PRACTICE_SEO.marketplace.path,
                        genre: 'ShoppingApplication',
                    }),
                ])}
            />
            {children}
        </MarketplaceShell>
    );
}
