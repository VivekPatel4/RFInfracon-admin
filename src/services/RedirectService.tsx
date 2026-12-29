import {
    deleteMethod,
    getMethod,
    postMethod,
    putMethod,
} from "./methods";

export const createRedirect = (data: any) => {
    return postMethod("/api/v1/redirect", data);
};

export const getAllRedirects = () => {
    return getMethod("/api/v1/redirect");
};

export const getActiveRedirects = () => {
    return getMethod("/api/v1/redirect/active");
};

export const updateRedirect = (id: string, data: any) => {
    return putMethod(`/api/v1/redirect/${id}`, data);
};

export const deleteRedirect = (id: string) => {
    return deleteMethod(`/api/v1/redirect/${id}`);
};
