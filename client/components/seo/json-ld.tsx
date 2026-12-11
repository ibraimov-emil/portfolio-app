/**
 * Renders JSON-LD structured data.
 *
 * A native <script> tag is the recommended approach for structured data — it is
 * not executable code, so next/script is unnecessary here.
 */
export function JsonLd({ data }: { data: unknown }) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
                __html: JSON.stringify(data).replace(/</g, "\\u003c"),
            }}
        />
    );
}
