import { ImageResponse } from "next/og";

import { SITE, SITE_URL } from "@/lib/site";

export const alt = "Emil Ibraimov — Frontend developer (React / Next.js)";
export const size = {
    width: 1200,
    height: 630,
};
export const contentType = "image/png";

export default function OpengraphImage() {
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
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 64,
                            height: 64,
                            borderRadius: 18,
                            background: "#c79e57",
                            color: "#16110c",
                            fontSize: 30,
                            fontWeight: 700,
                            letterSpacing: -1,
                        }}
                    >
                        EI
                    </div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: 2, textTransform: "uppercase", color: "#c79e57" }}>
                            Portfolio
                        </div>
                        <div style={{ fontSize: 20, color: "#b9ac95" }}>
                            {SITE_URL.replace(/^https?:\/\//, "")}
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 92,
                            fontWeight: 700,
                            letterSpacing: -3,
                            lineHeight: 1.02,
                        }}
                    >
                        Emil Ibraimov
                    </div>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 38,
                            color: "#e6d9bf",
                        }}
                    >
                        Frontend developer · React / Next.js
                    </div>
                    <div
                        style={{
                            display: "flex",
                            fontSize: 26,
                            color: "#b9ac95",
                        }}
                    >
                        4+ years · marketplaces, catalogs, maps, SEO, realtime
                    </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", gap: 14 }}>
                        {["Labs", "Blog", "Tools", "CV"].map((label) => (
                            <div
                                key={label}
                                style={{
                                    display: "flex",
                                    padding: "10px 22px",
                                    borderRadius: 999,
                                    border: "1px solid rgba(199, 158, 87, 0.5)",
                                    color: "#e6d9bf",
                                    fontSize: 24,
                                }}
                            >
                                {label}
                            </div>
                        ))}
                    </div>
                    <div style={{ display: "flex", fontSize: 22, color: "#8f8270" }}>
                        {SITE.email}
                    </div>
                </div>
            </div>
        ),
        size,
    );
}
