import Navbar from "@/components/shared/navbar";
import { SiteFooter } from "@/components/seo/site-footer";

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <>
            <Navbar />
            {children}
            <SiteFooter />
        </>
    );
}
