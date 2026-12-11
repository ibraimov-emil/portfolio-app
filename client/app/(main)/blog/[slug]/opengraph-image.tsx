import { ImageResponse } from "next/og";

import { getPostBySlug } from "@/services/post";
import { SITE, SITE_URL } from "@/lib/site";

export const alt = "Post from the Emil Ibraimov blog";
export const size = {
    width: 1200,
    height: 630,
};
export const contentType = "image/png";

export default async function BlogPostImage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const post = await getPostBySlug(slug).catch(() => null);

    const title = post?.title || "Blog — frontend notes";
    const excerpt = post?.excerpt || "Notes on frontend architecture, Next.js and product UI.";
    const titleSize = title.length > 70 ? 44 : title.length > 45 ? 54 : 64;

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    padding: "72px 80px",
                    background:
                        "radial-gradient(900px 520px at 88% 0%, #3b2a12 0%, #16110c 42%, #0c0a09 100%)",
                    color: "#f5f1e8",
                    fontFamily: "sans-serif",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: 56,
                                height: 56,
                                borderRadius: 16,
                                background: "#c79e57",
                                color: "#16110c",
                                fontSize: 26,
                                fontWeight: 700,
                            }}
                        >
                            EI
                        </div>
                        <div style={{ display: "flex", fontSize: 24, color: "#b9ac95" }}>
                            {SITE.name} · Blog
                        </div>
                    </div>
                    <div style={{ display: "flex", fontSize: 22, color: "#8f8270" }}>
                        {SITE_URL.replace(/^https?:\/\//, "")}
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                    <div
                        style={{
                            display: "flex",
                            fontSize: titleSize,
                            fontWeight: 700,
                            letterSpacing: -2,
                            lineHeight: 1.1,
                        }}
                    >
                        {title}
                    </div>
                    <div style={{ display: "flex", fontSize: 28, color: "#e6d9bf" }}>
                        {excerpt}
                    </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", fontSize: 22, color: "#b9ac95" }}>
                        React · Next.js · TypeScript · product UI
                    </div>
                    <div style={{ display: "flex", fontSize: 22, color: "#c79e57" }}>
                        Read the post →
                    </div>
                </div>
            </div>
        ),
        size,
    );
}
