import type React from 'react';
import type { Metadata } from 'next';

import { JsonLd } from '@/components/seo/json-ld';
import { buildPracticeMetadata } from '@/lib/seo';
import { graph, webApplicationSchema } from '@/lib/structured-data';
import { PRACTICE_SEO } from '@/lib/site';

export const metadata: Metadata = buildPracticeMetadata('audio-together');

export default function AudioTogetherLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={graph([
          webApplicationSchema({
            name: PRACTICE_SEO['audio-together'].title,
            description: PRACTICE_SEO['audio-together'].description,
            path: PRACTICE_SEO['audio-together'].path,
            genre: 'MusicApplication',
            features: [
              'Real-time synchronized playback',
              'Public and private rooms',
              'Custom track upload',
              'Curated music library',
              'Web Audio API visualization',
            ],
          }),
        ])}
      />
      {children}
    </>
  );
}