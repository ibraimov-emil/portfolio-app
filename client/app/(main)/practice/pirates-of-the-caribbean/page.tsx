import type { Metadata } from "next";
import { Golos_Text, Playfair_Display } from "next/font/google";
import { getServerLocale } from "@/lib/server-locale";
import { JsonLd } from "@/components/seo/json-ld";
import { graph, webApplicationSchema } from "@/lib/structured-data";
import PiratesOfTheCaribbean from "./pirates-of-the-caribbean";

/* Editorial maritime pairing:
   Playfair Display — high-contrast 18th-century display & italic accents.
   Golos Text — neutral, wide Cyrillic grotesque for body, labels and UI. */
const display = Playfair_Display({
    subsets: ["cyrillic", "latin"],
    weight: ["400", "500", "600", "700"],
    style: ["normal", "italic"],
    variable: "--font-potc-display",
    display: "swap",
});

const body = Golos_Text({
    subsets: ["cyrillic", "latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-potc-body",
    display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    const isRu = locale === "ru";
    const title = isRu
        ? "Проклятие пяти морей: Пираты Карибского моря"
        : "Curse of the Five Seas: Pirates of the Caribbean";
    const description = isRu
        ? "Интерактивная хроника пяти фильмов «Пираты Карибского моря»: ацтекское золото, кости лжеца, карта «Которую мужу не прочесть», источник молодости и трезубец Посейдона."
        : "An interactive chronicle of the five Pirates of the Caribbean films: Aztec gold, liar's dice, the map no husband can read, the Fountain of Youth and the Trident of Poseidon.";

    return {
        title,
        description,
        alternates: {
            canonical: "/practice/pirates-of-the-caribbean",
        },
        openGraph: {
            type: "website",
            title,
            description,
            url: "/practice/pirates-of-the-caribbean",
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

export default async function Page() {
    return (
        <>
            <JsonLd
                data={graph([
                    webApplicationSchema({
                        name: "Curse of the Five Seas: Pirates of the Caribbean",
                        description:
                            "An interactive chronicle of the five Pirates of the Caribbean films.",
                        path: "/practice/pirates-of-the-caribbean",
                        genre: "EntertainmentApplication",
                    }),
                ])}
            />
            <PiratesOfTheCaribbean
                className={`${display.variable} ${body.variable}`}
            />
        </>
    );
}
