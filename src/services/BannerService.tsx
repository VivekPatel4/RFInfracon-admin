import { postMethod, getMethod, putMethod, deleteMethod } from "./methods";

export interface Banner {
    _id: string;
    desktopImage: string;
    mobileImage: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface BannerResponse {
    statusCode: number;
    data: Banner;
    message: string;
    success: boolean;
}

export interface BannerListResponse {
    statusCode: number;
    data: Banner[];
    message: string;
    success: boolean;
}

export const createBanner = async (formData: FormData) => {
    const response = await postMethod<BannerResponse>("/api/v1/banner/create-banner", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const getAllBanners = async () => {
    const response = await getMethod<BannerListResponse>("/api/v1/banner/get-all-banners");
    return response;
};

export const getBannerById = async (id: string) => {
    const response = await getMethod<BannerResponse>(`/api/v1/banner/get-banner/${id}`);
    return response;
};

export const updateBanner = async (id: string, formData: FormData) => {
    const response = await putMethod<BannerResponse>(`/api/v1/banner/update-banner/${id}`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return response;
};

export const deleteBanner = async (id: string) => {
    const response = await deleteMethod<BannerResponse>(`/api/v1/banner/delete-banner/${id}`);
    return response;
};
