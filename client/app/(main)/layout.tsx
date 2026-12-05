import type { Metadata } from "next";
import Navbar from "@/components/shared/navbar";

export const metadata: Metadata = {
    title: "Emil Ibraimov | Frontend",
    description: "Frontend developer (React / Next.js) — Labs, resume, and tools",
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <>
            <Navbar />
            {children}
        </>
    );
}
