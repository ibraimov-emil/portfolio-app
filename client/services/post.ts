import { axiosInstance } from "@/services/axios";
import type { PostItem, PostsCombine } from "@/types/post";

const postPopulate = {
    cover: true,
};

const publishedFilters = {
    status: {
        $eq: "published",
    },
};

interface GetPostsOptions {
    pageSize?: number;
}

export const getPosts = async ({ pageSize = 100 }: GetPostsOptions = {}): Promise<PostsCombine> => {
    const { data } = await axiosInstance.get("/posts", {
        params: {
            filters: publishedFilters,
            populate: postPopulate,
            sort: ["publishedAt:desc", "createdAt:desc"],
            pagination: {
                pageSize,
            },
        },
    });

    return data;
};

export const getPostBySlug = async (slug: string): Promise<PostItem | null> => {
    const { data } = await axiosInstance.get<PostsCombine>("/posts", {
        params: {
            filters: {
                ...publishedFilters,
                slug: {
                    $eq: slug,
                },
            },
            populate: postPopulate,
            pagination: {
                pageSize: 1,
            },
        },
    });

    return data.data?.[0] ?? null;
};

export const getPostSlugs = async (): Promise<string[]> => {
    try {
        const { data } = await axiosInstance.get<PostsCombine>("/posts", {
            params: {
                filters: publishedFilters,
                fields: ["slug"],
                pagination: {
                    pageSize: 100,
                },
            },
        });

        return (data.data ?? []).map((post) => post.slug).filter(Boolean);
    } catch {
        return [];
    }
};
