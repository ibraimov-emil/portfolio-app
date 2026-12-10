import type { Metadata } from "next";
import { getServerLocale } from "@/lib/server-locale";
import HpStoryBook from "./hp-story-book";

export async function generateMetadata(): Promise<Metadata> {
    const locale = await getServerLocale();
    const isRu = locale === "ru";

    return {
        title: isRu
            ? "Хогвартс: книга приключений | Emil Ibraimov"
            : "Hogwarts: A Book of Adventures | Emil Ibraimov",
        description: isRu
            ? "Интерактивная история в стиле Хогвартса: распределяющая шляпа, семь глав, заклинания, смена тем факультетов и волшебные палочки вместо курсора."
            : "An interactive Hogwarts-style story: the Sorting Hat, seven chapters, spells, house theme switching and magic wands instead of a cursor.",
    };
}

export default function HpStoryBookPage() {
    return <HpStoryBook />;
}
