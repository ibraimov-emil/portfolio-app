import type { Metadata } from "next";
import { Golos_Text, Playfair_Display } from "next/font/google";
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

export const metadata: Metadata = {
    title: "Проклятие пяти морей: Пираты Карибского моря | Emil Ibraimov",
    description:
        "Интерактивная хроника пяти фильмов «Пираты Карибского моря»: ацтекское золото, кости лжеца, карта «Которую мужу не прочесть», источник молодости и трезубец Посейдона.",
};

export default function Page() {
    return (
        <PiratesOfTheCaribbean
            className={`${display.variable} ${body.variable}`}
        />
    );
}
