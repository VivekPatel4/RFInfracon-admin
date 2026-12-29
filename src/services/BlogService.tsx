import { postMethod, getMethod, putMethod, deleteMethod } from "./methods";

export interface FAQItem {
    question: string;
    answer: string;
}

export interface Blog {
    _id: string;
    title: string;
    category: string;
    tags: string[];
    recentArticles: string[];
    blogImages: { url: string; imageAlt: string }[];
    description: string;
    formate: "carousel" | "card" | "alternative" | "center";
    isActive: boolean;
    metaTitle?: string;
    metaKeywords?: string[];
    metaTags?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    ogTitle?: string;
    ogDescription?: string;
    structuredData?: string;
    focusKeywords?: string[];
    date?: string;
    slug?: string;
    createdAt: string;
    updatedAt: string;
    items?: { image: string; content: string; imageAlt?: string }[];
    faqs?: FAQItem[];
}

export interface BlogResponse {
    statusCode: number;
    data: Blog;
    message: string;
    success: boolean;
}

export interface BlogListResponse {
    statusCode: number;
    data: Blog[];
    message: string;
    success: boolean;
}

export const createBlog = async (formData: FormData) => {
    const response = await postMethod<BlogResponse>("/api/v1/blog/create-blog", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const getAllBlogs = async () => {
    const response = await getMethod<BlogListResponse>("/api/v1/blog/get-all-blogs");
    return response;
};

export const getBlogById = async (id: string) => {
    const response = await getMethod<BlogResponse>(`/api/v1/blog/get-blog/${id}`);
    return response;
};

export const updateBlog = async (id: string, formData: FormData) => {
    const response = await putMethod<BlogResponse>(`/api/v1/blog/update-blog/${id}`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const deleteBlog = async (id: string) => {
    const response = await deleteMethod<BlogResponse>(`/api/v1/blog/delete-blog/${id}`);
    return response;
};