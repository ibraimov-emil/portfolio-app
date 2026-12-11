import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/shared/container";

export default function NotFound() {
    return (
        <div className="min-h-[70vh] flex items-center">
            <Container className="text-center">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">404</p>
                <h1 className="mt-4 text-4xl font-bold tracking-tight">Page not found</h1>
                <p className="mt-4 text-muted-foreground">
                    The page you are looking for does not exist or has moved.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <Button asChild>
                        <Link href="/">Back home</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/labs">Open Labs</Link>
                    </Button>
                    <Button asChild variant="ghost">
                        <Link href="/blog">Read the blog</Link>
                    </Button>
                </div>
            </Container>
        </div>
    );
}
