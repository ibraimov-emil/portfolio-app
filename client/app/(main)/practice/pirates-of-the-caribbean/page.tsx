import type { Metadata } from "next";
import PiratesOfTheCaribbean from "./pirates-of-the-caribbean";

export const metadata: Metadata = {
    title: "Проклятие пяти морей: Пираты Карибского моря | Emil Ibraimov",
    description:
        "Интерактивный аттракцион по пяти фильмам «Пираты Карибского моря»: проклятое золото, луна и скелеты, перевёрнутый «Летучий голландец», кости с Джонсом, карта, девять песо, Калипсо, источник молодости, сирена и трезубец Посейдона.",
};

export default function PiratesOfTheCaribbeanPage() {
    return <PiratesOfTheCaribbean />;
}
