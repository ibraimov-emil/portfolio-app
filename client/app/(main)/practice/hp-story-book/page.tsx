import type { Metadata } from "next";
import { getServerLocale } from "@/lib/server-locale";
import { JsonLd } from "@/components/seo/json-ld";
import { graph, webApplicationSchema } from "@/lib/structured-data";
import HpStoryBook from "./hp-story-book";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    const isRu = locale === "ru";
    const title = isRu
        ? "Хогвартс: книга приключений"
        : "Hogwarts: A Book of Adventures";
    const description = isRu
        ? "Интерактивная история в стиле Хогвартса: распределяющая шляпа, семь глав, заклинания, смена тем факультетов и волшебные палочки вместо курсора."
        : "An interactive Hogwarts-style story: the Sorting Hat, seven chapters, spells, house theme switching and magic wands instead of a cursor.";

    return {
        title,
        description,
        alternates: {
            canonical: "/practice/hp-story-book",
        },
        openGraph: {
            type: "website",
            title,
            description,
            url: "/practice/hp-story-book",
            images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: title }],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/opengraph-image"],
        },
    };
}

export default function HpStoryBookPage() {
    return (
        <>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: "Hogwarts: A Book of Adventures",
                        description:
                            "An interactive Hogwarts-style story with the Sorting Hat, seven chapters and spells.",
                        path: "/practice/hp-story-book",
                        genre: "EntertainmentApplication",
                    }),
                ])}
            />
            <HpStoryBook />
        </>
    );
}
