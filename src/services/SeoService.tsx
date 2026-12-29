import {
    deleteMethod,
    getMethod,
    postMethod,
    putMethod,
} from "./methods";

export const createSeo = (data: any) => {
    return postMethod("/api/v1/seo", data);
};

export const getAllSeo = () => {
    return getMethod("/api/v1/seo");
};

export const getSeoByPage = (pageStr: string) => {
    return getMethod(`/api/v1/seo/${pageStr}`);
};

export const updateSeo = (id: string, data: any) => {
    return putMethod(`/api/v1/seo/${id}`, data);
};

export const deleteSeo = (id: string) => {
    return deleteMethod(`/api/v1/seo/${id}`);
};
