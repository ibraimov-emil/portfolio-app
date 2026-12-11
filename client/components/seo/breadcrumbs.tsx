import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbSchema } from "@/lib/structured-data";
import { cn } from "@/lib/utils";

export type BreadcrumbItem = {
    name: string;
    /** Path of the page, including the current one (used for JSON-LD). */
    href: string;
};

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
    className?: string;
}

/**
 * Visible breadcrumbs plus BreadcrumbList JSON-LD. Visible trails help both
 * users and search engines understand where a page sits in the site structure.
 */
export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
    const schemaItems = items.map((item) => ({
        name: item.name,
        path: item.href || "",
    }));

    return (
        <nav aria-label="Breadcrumb" className={cn("text-sm text-muted-foreground", className)}>
            <JsonLd data={breadcrumbSchema(schemaItems)} />
            <ol className="flex flex-wrap items-center gap-1.5">
                {items.map((item, index) => {
                    const isLast = index === items.length - 1;
                    return (
                        <li key={`${item.name}-${index}`} className="flex items-center gap-1.5">
                            {index > 0 && (
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                            )}
                            {item.href && !isLast ? (
                                <Link
                                    href={item.href}
                                    className="underline-offset-4 hover:text-foreground hover:underline"
                                >
                                    {item.name}
                                </Link>
                            ) : (
                                <span
                                    aria-current={isLast ? "page" : undefined}
                                    className={isLast ? "text-foreground" : undefined}
                                >
                                    {item.name}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
