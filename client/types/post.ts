import type { Meta, Photo } from "@/types/general";

export type PostStatus = "draft" | "pending_review" | "scheduled" | "published" | "rejected";
export type PostSource = "manual" | "n8n";

export interface PostsCombine {
    data: PostItem[];
    meta: Meta;
}

export interface PostItem {
    documentId: string;
    id: number;
    title: string;
    slug: string;
    excerpt?: string | null;
    body: string;
    cover?: Photo | null;
    status: PostStatus;
    source: PostSource;
    createdAt: string;
    updatedAt: string;
    publishedAt: string | null;
    locale?: string;
}
