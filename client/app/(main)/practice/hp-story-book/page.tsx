import type { Metadata } from "next";
import HpStoryBook from "./hp-story-book";

export const metadata: Metadata = {
    title: "Хогвартс: книга приключений | Emil Ibraimov",
    description:
        "Интерактивная история в стиле Хогвартса: распределяющая шляпа, семь глав, заклинания, смена тем факультетов и волшебные палочки вместо курсора.",
};

export default function HpStoryBookPage() {
    return <HpStoryBook />;
}
