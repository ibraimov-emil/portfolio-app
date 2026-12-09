import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import PiratesOfTheCaribbean from "./pirates-of-the-caribbean";

const display = Cormorant_Garamond({
    subsets: ["cyrillic", "latin"],
    weight: ["400", "500", "600", "700"],
    style: ["normal", "italic"],
    variable: "--font-potc-display",
    display: "swap",
});

const sans = Manrope({
    subsets: ["cyrillic", "latin"],
    variable: "--font-potc-sans",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Проклятие пяти морей: Пираты Карибского моря | Emil Ibraimov",
    description:
        "Интерактивный аттракцион по пяти фильмам «Пираты Карибского моря»: проклятое золото, луна и скелеты, перевёрнутый «Летучий голландец», кости с Джонсом, карта «Которую мужу не прочесть», девять песо, Калипсо, источник молодости, сирена и трезубец Посейдона.",
};

export default function PiratesOfTheCaribbeanPage() {
    return (
        <PiratesOfTheCaribbean
            className={`${display.variable} ${sans.variable}`}
        />
    );
}
