import type { Metadata } from "next";
import { Golos_Text, Playfair_Display } from "next/font/google";
import { getServerLocale } from "@/lib/server-locale";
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

    return {
        title: isRu
            ? "Проклятие пяти морей: Пираты Карибского моря | Emil Ibraimov"
            : "Curse of the Five Seas: Pirates of the Caribbean | Emil Ibraimov",
        description: isRu
            ? "Интерактивная хроника пяти фильмов «Пираты Карибского моря»: ацтекское золото, кости лжеца, карта «Которую мужу не прочесть», источник молодости и трезубец Посейдона."
            : "An interactive chronicle of the five Pirates of the Caribbean films: Aztec gold, liar's dice, the map no husband can read, the Fountain of Youth and the Trident of Poseidon.",
    };
}

export default function Page() {
    return (
        <PiratesOfTheCaribbean
            className={`${display.variable} ${body.variable}`}
        />
    );
}
