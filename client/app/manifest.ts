import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Emil Ibraimov — Frontend developer",
        short_name: "Emil Ibraimov",
        description:
            "Portfolio, interactive React / Next.js labs, a frontend blog, a personal time tracker and a full CV.",
        start_url: "/",
        display: "standalone",
        background_color: "#0c0a09",
        theme_color: "#0c0a09",
        lang: "en",
        categories: ["portfolio", "technology", "developer"],
        icons: [
            {
                src: "/favicon.ico",
                sizes: "any",
                type: "image/x-icon",
            },
        ],
    };
}
