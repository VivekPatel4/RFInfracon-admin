import { postMethod, getMethod, putMethod } from "./methods";

export interface ContactInfo {
    _id: string;
    phoneNumber: string;
    email: string;
    address: string;
    mapLink: string;
    manufacturingAddress?: string;
    manufacturingMapLink?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface ContactInfoResponse {
    statusCode: number;
    data: ContactInfo;
    message: string;
    success: boolean;
}

export interface ContactInfoListResponse {
    statusCode: number;
    data: ContactInfo[];
    message: string;
    success: boolean;
}

export const createContactInfo = async (data: any) => {
    const response = await postMethod<ContactInfoResponse>("/api/v1/contact-info/create-contact-info", data);
    return response;
};

export const getAllContactInfo = async () => {
    const response = await getMethod<ContactInfoListResponse>("/api/v1/contact-info/get-all-contact-info");
    return response;
};

export const getContactInfoById = async (id: string) => {
    const response = await getMethod<ContactInfoResponse>(`/api/v1/contact-info/get-contact-info/${id}`);
    return response;
};

export const updateContactInfo = async (id: string, data: any) => {
    const response = await putMethod<ContactInfoResponse>(`/api/v1/contact-info/update-contact-info/${id}`, data);
    return response;
};
